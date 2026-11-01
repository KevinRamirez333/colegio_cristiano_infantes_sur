import type { PoolConnection } from 'mysql2/promise';
import { GradoRepository, GradoSelector } from '../../grado.repository';
import { Grado } from '../../domain/grado';
import { LibroDeGrado } from '../../domain/libroDeGrado';
import { MateriaDeGrado } from '../../domain/materiaDeGrado';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface GradoParaBitacora {
  id_nivel: number;
  nombre: string;
  estado: number;
}

// Lee los datos del grado necesarios para armar la bitácora y bloquea su fila hasta que termine
// la transacción.
async function leerGradoParaBitacora(conexion: PoolConnection, id: number): Promise<GradoParaBitacora> {
  const [filas]: any = await conexion.query(
    'select id_nivel, nombre, estado from grados where id_grado = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Grado no encontrado');
  }
  return filas[0] as GradoParaBitacora;
}

// Nombre del nivel educativo para que la bitácora muestre texto y no un id.
async function leerNombreNivel(conexion: PoolConnection, idNivel: number): Promise<string> {
  const [filas]: any = await conexion.query('select nombre from nivel_educativo where id_nivel = ?', [idNivel]);
  return filas[0]?.nombre ?? '';
}

function describirGrado(nombre: string, nivel: string): string {
  return `Grado ${nombre} - ${nivel}`;
}

// Texto de la bitácora de un vínculo: "Matemática - 1ro Básico".
async function describirVinculoMateriaGrado(
  conexion: PoolConnection,
  idMateria: number,
  idGrado: number,
): Promise<string> {
  const [filas]: any = await conexion.query(
    `select m.nombre as materia, g.nombre as grado
     from materias m, grados g
     where m.id_materia = ? and g.id_grado = ?`,
    [idMateria, idGrado],
  );
  return `${filas[0].materia} - ${filas[0].grado}`;
}

export class GradoRepositoryMySQL implements GradoRepository {
  async crearGrado(grado: Grado, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query('insert into grados (id_nivel, nombre) values (?, ?)', [
        grado.id_nivel,
        grado.nombre,
      ]);
      const id = result.insertId as number;
      const nivel = await leerNombreNivel(conexion, grado.id_nivel);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.GRADOS,
        registro_id: id,
        descripcion_resumen: describirGrado(grado.nombre, nivel),
        proceso: PROCESOS_BITACORA.GRADOS,
        accion: 'INSERT',
        datos_nuevos: { nivel, nombre: grado.nombre },
      });
      return id;
    });
  }
  async obtenerGrados(): Promise<Grado[]> {
    const query = `SELECT
      g.id_grado, g.id_nivel, g.nombre,
      CASE WHEN g.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      n.nombre AS nivel
      FROM grados g
      INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerGradosSelector(): Promise<GradoSelector[]> {
    const query = `SELECT
      g.id_grado, g.id_nivel, g.nombre,
      n.nombre AS nivel
      FROM grados g
      INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
      WHERE g.estado = 1
      ORDER BY g.nombre`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerGradoPorId(id: number): Promise<Grado | null> {
    const query = `SELECT
      g.id_grado, g.id_nivel, g.nombre,
      CASE WHEN g.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      n.nombre AS nivel
      FROM grados g
      INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
      WHERE g.id_grado = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Grado;
  }
  async obtenerGradoPorNombreYNivel(nombre: string, id_nivel: number): Promise<Grado | null> {
    const query = `SELECT
      g.id_grado, g.id_nivel, g.nombre,
      CASE WHEN g.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      n.nombre AS nivel
      FROM grados g
      INNER JOIN nivel_educativo n ON g.id_nivel = n.id_nivel
      WHERE g.nombre = ? AND g.id_nivel = ?`;
    const [rows]: any = await connector.query(query, [nombre, id_nivel]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Grado;
  }
  async actualizarGrado(id: number, grado: Grado, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerGradoParaBitacora(conexion, id);
      const nivelAnterior = await leerNombreNivel(conexion, actual.id_nivel);
      const nivelNuevo = await leerNombreNivel(conexion, grado.id_nivel);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nivel: nivelAnterior, nombre: actual.nombre },
        { nivel: nivelNuevo, nombre: grado.nombre },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update grados set id_nivel = ?, nombre = ? where id_grado = ?', [
        grado.id_nivel,
        grado.nombre,
        id,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.GRADOS,
        registro_id: id,
        descripcion_resumen: describirGrado(actual.nombre, nivelAnterior),
        proceso: PROCESOS_BITACORA.GRADOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarGrado(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarGrado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const grado = await leerGradoParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(grado.estado) === activo) {
        return;
      }
      const nivel = await leerNombreNivel(conexion, grado.id_nivel);
      await conexion.query('update grados set estado = ? where id_grado = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.GRADOS,
        registro_id: id,
        descripcion_resumen: describirGrado(grado.nombre, nivel),
        proceso: PROCESOS_BITACORA.GRADOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
  async obtenerLibrosDeGrado(idGrado: number): Promise<LibroDeGrado[]> {
    const query = `SELECT l.id_libro, l.nombre,
      CASE WHEN lg.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM libro_grado lg
      INNER JOIN libros l ON lg.id_libro = l.id_libro
      WHERE lg.id_grado = ?`;
    const [rows]: any = await connector.query(query, [idGrado]);
    return rows;
  }
  async obtenerMateriasDeGrado(idGrado: number): Promise<MateriaDeGrado[]> {
    const query = `SELECT m.id_materia, m.nombre,
      CASE WHEN mg.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materia_grado mg
      INNER JOIN materias m ON mg.id_materia = m.id_materia
      WHERE mg.id_grado = ?`;
    const [rows]: any = await connector.query(query, [idGrado]);
    return rows;
  }
  // Asignar una materia a un grado es un INSERT la primera vez y un UPDATE (inactivo -> activo)
  // si el vínculo ya existía desactivado. Si ya estaba activo no cambia nada y no se registra.
  async asignarMateriaAGrado(idGrado: number, idMateria: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado from materia_grado where id_materia = ? and id_grado = ? for update',
        [idMateria, idGrado],
      );
      const vinculoExistente = vinculos.length > 0;
      if (vinculoExistente && vinculos[0].estado) {
        return;
      }

      await conexion.query(
        `insert into materia_grado (id_materia, id_grado) values (?, ?)
         on duplicate key update estado = 1`,
        [idMateria, idGrado],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.MATERIA_GRADO,
        registro_id: `${idMateria}-${idGrado}`,
        descripcion_resumen: await describirVinculoMateriaGrado(conexion, idMateria, idGrado),
        proceso: PROCESOS_BITACORA.GRADOS,
        accion: vinculoExistente ? 'UPDATE' : 'INSERT',
        datos_anteriores: vinculoExistente ? { estado: 'inactivo' } : null,
        datos_nuevos: { estado: 'activo' },
      });
    });
  }
  async desactivarMateriaDeGrado(idGrado: number, idMateria: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        'select estado from materia_grado where id_materia = ? and id_grado = ? for update',
        [idMateria, idGrado],
      );
      if (vinculos.length === 0 || !vinculos[0].estado) {
        return;
      }

      await conexion.query('update materia_grado set estado = 0 where id_materia = ? and id_grado = ?', [
        idMateria,
        idGrado,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.MATERIA_GRADO,
        registro_id: `${idMateria}-${idGrado}`,
        descripcion_resumen: await describirVinculoMateriaGrado(conexion, idMateria, idGrado),
        proceso: PROCESOS_BITACORA.GRADOS,
        accion: 'UPDATE',
        datos_anteriores: { estado: 'activo' },
        datos_nuevos: { estado: 'inactivo' },
      });
    });
  }
}
