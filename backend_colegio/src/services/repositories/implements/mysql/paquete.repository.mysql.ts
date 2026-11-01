import type { PoolConnection } from 'mysql2/promise';
import { PaqueteRepository } from '../../paquete.repository';
import { Paquete } from '../../domain/paquete';
import { PaqueteLibro } from '../../domain/paqueteLibro';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import { FilaContenidoPaquete } from '../../../interfaces/reportes/reportesAdministrativos/reportesPaquetes/catalogoPaquetes/datosReporteCatalogoPaquetes';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface PaqueteParaBitacora {
  id_grado: number;
  nombre: string;
  descripcion: string | null;
  estado: number;
}

// Lee los datos del paquete necesarios para armar la bitácora y bloquea su fila hasta que termine
// la transacción.
async function leerPaqueteParaBitacora(conexion: PoolConnection, id: number): Promise<PaqueteParaBitacora> {
  const [filas]: any = await conexion.query(
    'select id_grado, nombre, descripcion, estado from paquetes where id_paquete = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Paquete no encontrado');
  }
  return filas[0] as PaqueteParaBitacora;
}

// Nombre del grado para que la bitácora muestre texto y no un id.
async function leerNombreGrado(conexion: PoolConnection, idGrado: number): Promise<string> {
  const [filas]: any = await conexion.query('select nombre from grados where id_grado = ?', [idGrado]);
  return filas[0]?.nombre ?? '';
}

function describirPaquete(nombre: string, grado: string): string {
  return `Paquete ${nombre} - ${grado}`;
}

// Texto de la bitácora de un vínculo: "Paquete A - 1ro Básico - Libro de Matemática".
async function describirVinculoPaqueteLibro(
  conexion: PoolConnection,
  idPaquete: number,
  idLibro: number,
): Promise<string> {
  const [filas]: any = await conexion.query(
    `select p.nombre as paquete, g.nombre as grado, l.nombre as libro
     from paquetes p
     inner join grados g on g.id_grado = p.id_grado, libros l
     where p.id_paquete = ? and l.id_libro = ?`,
    [idPaquete, idLibro],
  );
  return `${describirPaquete(filas[0].paquete, filas[0].grado)} - ${filas[0].libro}`;
}

export class PaqueteRepositoryMySQL implements PaqueteRepository {
  async crearPaquete(paquete: Paquete, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query(
        'insert into paquetes (id_grado, nombre, descripcion) values (?, ?, ?)',
        [paquete.id_grado, paquete.nombre, paquete.descripcion],
      );
      const id = result.insertId as number;
      const grado = await leerNombreGrado(conexion, paquete.id_grado);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAQUETES,
        registro_id: id,
        descripcion_resumen: describirPaquete(paquete.nombre, grado),
        proceso: PROCESOS_BITACORA.PAQUETES,
        accion: 'INSERT',
        datos_nuevos: { grado, nombre: paquete.nombre, descripcion: paquete.descripcion ?? null },
      });
      return id;
    });
  }
  async obtenerPaquetes(): Promise<Paquete[]> {
    const query = `SELECT
      p.id_paquete, p.id_grado, p.nombre, p.descripcion,
      CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      g.nombre AS grado,
      COALESCE((SELECT SUM(l.monto) FROM paquete_libros pl INNER JOIN libros l
        ON l.id_libro = pl.id_libro WHERE pl.id_paquete = p.id_paquete AND
        pl.estado = 1 AND l.estado = 1), 0) AS monto
      FROM paquetes p
      INNER JOIN grados g ON p.id_grado = g.id_grado`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerPaquetePorId(id: number): Promise<Paquete | null> {
    const query = `SELECT
      p.id_paquete, p.id_grado, p.nombre, p.descripcion,
      CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      g.nombre AS grado,
      COALESCE((SELECT SUM(l.monto) FROM paquete_libros pl INNER JOIN libros l
        ON l.id_libro = pl.id_libro WHERE pl.id_paquete = p.id_paquete AND
        pl.estado = 1 AND l.estado = 1), 0) AS monto
      FROM paquetes p
      INNER JOIN grados g ON p.id_grado = g.id_grado
      WHERE p.id_paquete = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Paquete;
  }
  async obtenerPaquetePorNombreYGrado(nombre: string, id_grado: number): Promise<Paquete | null> {
    const query = `SELECT
      p.id_paquete, p.id_grado, p.nombre, p.descripcion,
      CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      g.nombre AS grado
      FROM paquetes p
      INNER JOIN grados g ON p.id_grado = g.id_grado
      WHERE p.nombre = ? AND p.id_grado = ?`;
    const [rows]: any = await connector.query(query, [nombre, id_grado]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Paquete;
  }
  async actualizarPaquete(id: number, paquete: Paquete, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerPaqueteParaBitacora(conexion, id);
      const gradoAnterior = await leerNombreGrado(conexion, actual.id_grado);
      const gradoNuevo = await leerNombreGrado(conexion, paquete.id_grado);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { grado: gradoAnterior, nombre: actual.nombre, descripcion: actual.descripcion },
        { grado: gradoNuevo, nombre: paquete.nombre, descripcion: paquete.descripcion ?? null },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update paquetes set id_grado = ?, nombre = ?, descripcion = ? where id_paquete = ?', [
        paquete.id_grado,
        paquete.nombre,
        paquete.descripcion,
        id,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAQUETES,
        registro_id: id,
        descripcion_resumen: describirPaquete(actual.nombre, gradoAnterior),
        proceso: PROCESOS_BITACORA.PAQUETES,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarPaquete(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarPaquete(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const paquete = await leerPaqueteParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(paquete.estado) === activo) {
        return;
      }
      const grado = await leerNombreGrado(conexion, paquete.id_grado);
      await conexion.query('update paquetes set estado = ? where id_paquete = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAQUETES,
        registro_id: id,
        descripcion_resumen: describirPaquete(paquete.nombre, grado),
        proceso: PROCESOS_BITACORA.PAQUETES,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
  async obtenerLibrosDePaquete(idPaquete: number): Promise<PaqueteLibro[]> {
    const query = `SELECT l.id_libro, l.nombre, l.monto,
      CASE WHEN pl.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM paquete_libros pl
      INNER JOIN libros l ON pl.id_libro = l.id_libro
      WHERE pl.id_paquete = ?`;
    const [rows]: any = await connector.query(query, [idPaquete]);
    return rows;
  }
  // Asignar un libro a un paquete es un INSERT la primera vez y un UPDATE (inactivo -> activo) si
  // el vínculo ya existía desactivado. Si ya estaba activo no cambia nada y no se registra.
  async asignarLibroAPaquete(idPaquete: number, idLibro: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado from paquete_libros where id_paquete = ? and id_libro = ? for update',
        [idPaquete, idLibro],
      );
      const vinculoExistente = vinculos.length > 0;
      if (vinculoExistente && vinculos[0].estado) {
        return;
      }

      await conexion.query(
        `insert into paquete_libros (id_paquete, id_libro) values (?, ?)
         on duplicate key update estado = 1`,
        [idPaquete, idLibro],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAQUETE_LIBROS,
        registro_id: `${idPaquete}-${idLibro}`,
        descripcion_resumen: await describirVinculoPaqueteLibro(conexion, idPaquete, idLibro),
        proceso: PROCESOS_BITACORA.PAQUETES,
        accion: vinculoExistente ? 'UPDATE' : 'INSERT',
        datos_anteriores: vinculoExistente ? { estado: 'inactivo' } : null,
        datos_nuevos: { estado: 'activo' },
      });
    });
  }
  async desactivarLibroDePaquete(idPaquete: number, idLibro: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado from paquete_libros where id_paquete = ? and id_libro = ? for update',
        [idPaquete, idLibro],
      );
      if (vinculos.length === 0 || !vinculos[0].estado) {
        return;
      }

      await conexion.query('update paquete_libros set estado = 0 where id_paquete = ? and id_libro = ?', [
        idPaquete,
        idLibro,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PAQUETE_LIBROS,
        registro_id: `${idPaquete}-${idLibro}`,
        descripcion_resumen: await describirVinculoPaqueteLibro(conexion, idPaquete, idLibro),
        proceso: PROCESOS_BITACORA.PAQUETES,
        accion: 'UPDATE',
        datos_anteriores: { estado: 'activo' },
        datos_nuevos: { estado: 'inactivo' },
      });
    });
  }
  // LEFT JOIN hacia paquete_libros/libros: un paquete sin ningún libro vinculado igual
  // aparece (con id_libro/libro/monto/estado_libro en null), mismo criterio que un grado
  // sin materias en reportesMateriasDisponibles.
  async obtenerContenidoParaReporte(): Promise<FilaContenidoPaquete[]> {
    const query = `SELECT p.id_paquete, p.nombre AS paquete, g.nombre AS grado,
      CASE WHEN p.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado_paquete,
      l.id_libro, l.nombre AS libro, l.monto,
      CASE WHEN pl.id_paquete IS NULL THEN NULL WHEN pl.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado_libro
      FROM paquetes p
      INNER JOIN grados g ON p.id_grado = g.id_grado
      LEFT JOIN paquete_libros pl ON pl.id_paquete = p.id_paquete
      LEFT JOIN libros l ON l.id_libro = pl.id_libro
      ORDER BY p.nombre, l.nombre`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
}
