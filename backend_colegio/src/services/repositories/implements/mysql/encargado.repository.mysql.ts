import { EncargadoGradoFila, EncargadoRepository, EncargadoSelector } from '../../encargado.repository';
import { Encargado } from '../../domain/encargado';
import { AlumnoDeEncargado } from '../../domain/alumnoDeEncargado';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface EncargadoParaBitacora {
  nombre: string;
  apellido: string;
  dpi: string;
  telefono: string | null;
  direccion: string | null;
  estado: number;
}

// Lee los datos del encargado necesarios para armar la bitácora y bloquea su fila hasta que
// termine la transacción.
async function leerEncargadoParaBitacora(conexion: PoolConnection, id: number): Promise<EncargadoParaBitacora> {
  const [filas]: any = await conexion.query(
    'select nombre, apellido, dpi, telefono, direccion, estado from encargados where id_encargado = ? for update',
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Encargado no encontrado');
  }
  return filas[0] as EncargadoParaBitacora;
}

function describirEncargado(nombre: string, apellido: string): string {
  return `${nombre} ${apellido}`;
}

export class EncargadoRepositoryMySQL implements EncargadoRepository {
  async crearEncargado(encargado: Encargado, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query(
        'insert into encargados (nombre, apellido, dpi, telefono, direccion) values (?, ?, ?, ?, ?)',
        [
          encargado.nombre,
          encargado.apellido,
          encargado.dpi,
          encargado.telefono ?? null,
          encargado.direccion ?? null,
        ],
      );
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ENCARGADOS,
        registro_id: id,
        descripcion_resumen: describirEncargado(encargado.nombre, encargado.apellido),
        proceso: PROCESOS_BITACORA.ENCARGADOS,
        accion: 'INSERT',
        datos_nuevos: {
          nombre: encargado.nombre,
          apellido: encargado.apellido,
          dpi: encargado.dpi,
          telefono: encargado.telefono ?? null,
          direccion: encargado.direccion ?? null,
        },
      });
      return id;
    });
  }
  async obtenerEncargados(): Promise<Encargado[]> {
    const query = `SELECT e.id_encargado, e.nombre, e.apellido, e.dpi, e.telefono, e.direccion,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      (SELECT GROUP_CONCAT(CONCAT(al.nombre, ' ', al.apellido) SEPARATOR ', ')
       FROM alumno_encargado ae JOIN alumnos al ON al.id_alumno = ae.id_alumno
       WHERE ae.id_encargado = e.id_encargado AND ae.estado = 1) AS alumnos
      FROM encargados e`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEncargadosSelector(): Promise<EncargadoSelector[]> {
    const query = `SELECT id_encargado, nombre, apellido, dpi, telefono
      FROM encargados
      WHERE estado = 1
      ORDER BY nombre, apellido`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerEncargadoPorId(id: number): Promise<Encargado | null> {
    const query = `SELECT e.id_encargado, e.nombre, e.apellido, e.dpi, e.telefono, e.direccion,
      CASE WHEN e.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      (SELECT GROUP_CONCAT(CONCAT(al.nombre, ' ', al.apellido) SEPARATOR ', ')
       FROM alumno_encargado ae JOIN alumnos al ON al.id_alumno = ae.id_alumno
       WHERE ae.id_encargado = e.id_encargado AND ae.estado = 1) AS alumnos
      FROM encargados e WHERE e.id_encargado = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Encargado;
  }
  async actualizarEncargado(id: number, encargado: Encargado, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerEncargadoParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        {
          nombre: actual.nombre,
          apellido: actual.apellido,
          dpi: actual.dpi,
          telefono: actual.telefono,
          direccion: actual.direccion,
        },
        {
          nombre: encargado.nombre,
          apellido: encargado.apellido,
          dpi: encargado.dpi,
          telefono: encargado.telefono ?? null,
          direccion: encargado.direccion ?? null,
        },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query(
        'update encargados set nombre = ?, apellido = ?, dpi = ?, telefono = ?, direccion = ? where id_encargado = ?',
        [
          encargado.nombre,
          encargado.apellido,
          encargado.dpi,
          encargado.telefono ?? null,
          encargado.direccion ?? null,
          id,
        ],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ENCARGADOS,
        registro_id: id,
        descripcion_resumen: describirEncargado(actual.nombre, actual.apellido),
        proceso: PROCESOS_BITACORA.ENCARGADOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarEncargado(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarEncargado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const encargado = await leerEncargadoParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(encargado.estado) === activo) {
        return;
      }
      await conexion.query('update encargados set estado = ? where id_encargado = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ENCARGADOS,
        registro_id: id,
        descripcion_resumen: describirEncargado(encargado.nombre, encargado.apellido),
        proceso: PROCESOS_BITACORA.ENCARGADOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
  async obtenerAlumnosDeEncargado(idEncargado: number): Promise<AlumnoDeEncargado[]> {
    const query = `SELECT al.id_alumno, al.nombre, al.apellido,
      CASE WHEN ae.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM alumno_encargado ae
      INNER JOIN alumnos al ON al.id_alumno = ae.id_alumno
      WHERE ae.id_encargado = ?`;
    const [rows]: any = await connector.query(query, [idEncargado]);
    return rows;
  }
  async existeVinculoActivo(idAlumno: string, idEncargado: number): Promise<boolean> {
    const query = `SELECT 1
      FROM alumno_encargado ae
      INNER JOIN encargados e ON e.id_encargado = ae.id_encargado
      WHERE ae.id_alumno = ? AND ae.id_encargado = ? AND ae.estado = 1 AND e.estado = 1
      LIMIT 1`;
    const [rows]: any = await connector.query(query, [idAlumno, idEncargado]);
    return rows.length > 0;
  }
  async obtenerEncargadosPorGradoYCiclo(
    idGrado: number,
    idCiclo: number,
    idGradoSeccion: number | null,
  ): Promise<EncargadoGradoFila[]> {
    const condicionSeccion = idGradoSeccion !== null ? 'AND i.id_grado_seccion = ?' : '';
    const query = `SELECT
      a.id_alumno, a.nombre AS alumno_nombre, a.apellido AS alumno_apellido, s.nombre AS seccion,
      e.id_encargado, e.nombre AS encargado_nombre, e.apellido AS encargado_apellido, e.telefono, e.direccion
      FROM inscripciones i
      INNER JOIN alumnos a ON i.id_alumno = a.id_alumno
      INNER JOIN grado_seccion gs ON i.id_grado_seccion = gs.id_grado_seccion
      INNER JOIN secciones s ON gs.id_seccion = s.id_seccion
      LEFT JOIN alumno_encargado ae ON ae.id_alumno = a.id_alumno AND ae.estado = 1
      LEFT JOIN encargados e ON e.id_encargado = ae.id_encargado AND e.estado = 1
      WHERE gs.id_grado = ? AND gs.id_ciclo = ? AND i.estado = 1 ${condicionSeccion}
      ORDER BY s.nombre, e.apellido, e.nombre, a.nombre, a.apellido`;
    const params = idGradoSeccion !== null ? [idGrado, idCiclo, idGradoSeccion] : [idGrado, idCiclo];
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
}
