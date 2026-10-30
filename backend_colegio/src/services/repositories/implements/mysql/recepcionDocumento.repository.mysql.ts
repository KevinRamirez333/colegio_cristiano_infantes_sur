import {
  FilaRecepcionParaReporte,
  RecepcionDocumentoFiltros,
  RecepcionDocumentoRepository,
} from '../../recepcionDocumento.repository';
import { RecepcionDocumento } from '../../domain/recepcionDocumento';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';

interface RecepcionParaBitacora {
  id_alumno: string;
  id_tipo_documento: number;
  id_ciclo: number;
  estado: 'pendiente' | 'recibido' | 'incompleto';
  fecha_recepcion: string | null;
  activo: number;
}

// Lee la recepción con la fecha ya formateada (así no hay cambios falsos al compararla con lo que
// envía el formulario) y bloquea su fila hasta que termine la transacción.
async function leerRecepcionParaBitacora(conexion: PoolConnection, id: number): Promise<RecepcionParaBitacora> {
  const [filas]: any = await conexion.query(
    `select id_alumno, id_tipo_documento, id_ciclo, estado,
       DATE_FORMAT(fecha_recepcion, '%Y-%m-%d') as fecha_recepcion, activo
     from recepcion_documentos where id_recepcion = ? for update`,
    [id],
  );
  if (filas.length === 0) {
    throw new Error('Recepción no encontrada');
  }
  return filas[0] as RecepcionParaBitacora;
}

// "Alumno - Documento - Ciclo año"
async function describirRecepcion(
  conexion: PoolConnection,
  idAlumno: string,
  idTipoDocumento: number,
  idCiclo: number,
): Promise<string> {
  const [filas]: any = await conexion.query(
    `select concat(a.nombre, ' ', a.apellido) as alumno, t.nombre as documento, c.anio
     from alumnos a, tipo_documento t, ciclo_escolar c
     where a.id_alumno = ? and t.id_tipo_documento = ? and c.id_ciclo = ?`,
    [idAlumno, idTipoDocumento, idCiclo],
  );
  if (filas.length === 0) {
    throw new Error('Alumno, documento o ciclo no encontrado');
  }
  return `${filas[0].alumno} - ${filas[0].documento} - Ciclo ${filas[0].anio}`;
}

export class RecepcionDocumentoRepositoryMySQL implements RecepcionDocumentoRepository {
  async crearRecepcion(recepcion: RecepcionDocumento, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query(
        'insert into recepcion_documentos (id_alumno, id_tipo_documento, id_ciclo, id_encargado, fecha_recepcion, estado) values (?, ?, ?, ?, ?, ?)',
        [
          recepcion.id_alumno,
          recepcion.id_tipo_documento,
          recepcion.id_ciclo,
          recepcion.id_encargado,
          recepcion.fecha_recepcion,
          recepcion.estado,
        ],
      );
      const id = result.insertId as number;
      const guardada = await leerRecepcionParaBitacora(conexion, id);
      const [encargados]: any = await conexion.query(
        `select concat(nombre, ' ', apellido) as encargado from encargados where id_encargado = ?`,
        [recepcion.id_encargado],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.RECEPCION_DOCUMENTOS,
        registro_id: id,
        descripcion_resumen: await describirRecepcion(
          conexion,
          recepcion.id_alumno,
          recepcion.id_tipo_documento,
          recepcion.id_ciclo,
        ),
        proceso: PROCESOS_BITACORA.RECEPCION_DOCUMENTOS,
        accion: 'INSERT',
        datos_nuevos: {
          estado: guardada.estado,
          fecha_recepcion: guardada.fecha_recepcion,
          encargado: encargados[0]?.encargado ?? null,
        },
      });
      return id;
    });
  }
  async obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]> {
    let query = `SELECT r.id_recepcion, r.id_alumno, r.id_tipo_documento, r.id_ciclo, r.id_encargado, r.fecha_recepcion, r.estado,
      CASE WHEN r.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido, e.nombre AS encargado_nombre, e.apellido AS encargado_apellido
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      JOIN encargados e ON e.id_encargado = r.id_encargado`;
    const condiciones: string[] = [];
    const params: any[] = [];
    if (filtros?.id_alumno) {
      condiciones.push('r.id_alumno = ?');
      params.push(filtros.id_alumno);
    }
    if (filtros?.id_ciclo) {
      condiciones.push('r.id_ciclo = ?');
      params.push(filtros.id_ciclo);
    }
    if (condiciones.length > 0) {
      query += ' WHERE ' + condiciones.join(' AND ');
    }
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
  async obtenerRecepcionPorId(id: number): Promise<RecepcionDocumento | null> {
    const query = `SELECT r.id_recepcion, r.id_alumno, r.id_tipo_documento, r.id_ciclo, r.id_encargado, r.fecha_recepcion, r.estado,
      CASE WHEN r.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido, e.nombre AS encargado_nombre, e.apellido AS encargado_apellido
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      JOIN encargados e ON e.id_encargado = r.id_encargado
      WHERE r.id_recepcion = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as RecepcionDocumento;
  }
  async obtenerRecepcionPorAlumnoTipoDocumentoCiclo(
    id_alumno: string,
    id_tipo_documento: number,
    id_ciclo: number,
  ): Promise<RecepcionDocumento | null> {
    const query = `SELECT r.id_recepcion, r.id_alumno, r.id_tipo_documento, r.id_ciclo, r.id_encargado, r.fecha_recepcion, r.estado,
      CASE WHEN r.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido, e.nombre AS encargado_nombre, e.apellido AS encargado_apellido
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      JOIN encargados e ON e.id_encargado = r.id_encargado
      WHERE r.id_alumno = ? AND r.id_tipo_documento = ? AND r.id_ciclo = ? AND r.activo = 1`;
    const [rows]: any = await connector.query(query, [id_alumno, id_tipo_documento, id_ciclo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as RecepcionDocumento;
  }
  async editarRecepcion(id: number, recepcion: RecepcionDocumento, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerRecepcionParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { estado: actual.estado, fecha_recepcion: actual.fecha_recepcion },
        { estado: recepcion.estado, fecha_recepcion: recepcion.fecha_recepcion ?? null },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update recepcion_documentos set estado = ?, fecha_recepcion = ? where id_recepcion = ?', [
        recepcion.estado,
        recepcion.fecha_recepcion ?? null,
        id,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.RECEPCION_DOCUMENTOS,
        registro_id: id,
        descripcion_resumen: await describirRecepcion(
          conexion,
          actual.id_alumno,
          actual.id_tipo_documento,
          actual.id_ciclo,
        ),
        proceso: PROCESOS_BITACORA.RECEPCION_DOCUMENTOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async anularRecepcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const recepcion = await leerRecepcionParaBitacora(conexion, id);
      // Si ya está anulada no hay nada que cambiar ni que registrar.
      if (!Boolean(recepcion.activo)) {
        return;
      }
      await conexion.query('update recepcion_documentos set activo = 0 where id_recepcion = ?', [id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.RECEPCION_DOCUMENTOS,
        registro_id: id,
        descripcion_resumen: await describirRecepcion(
          conexion,
          recepcion.id_alumno,
          recepcion.id_tipo_documento,
          recepcion.id_ciclo,
        ),
        proceso: PROCESOS_BITACORA.RECEPCION_DOCUMENTOS,
        accion: 'ANULACION',
        motivo,
        datos_anteriores: { estado_registro: 'activo' },
        datos_nuevos: { estado_registro: 'anulado' },
      });
    });
  }
  // Reactivar una recepción anulada no pide motivo (acción de bajo riesgo).
  async activarRecepcion(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const recepcion = await leerRecepcionParaBitacora(conexion, id);
      // Si ya está activa no hay nada que cambiar ni que registrar.
      if (Boolean(recepcion.activo)) {
        return;
      }
      await conexion.query('update recepcion_documentos set activo = 1 where id_recepcion = ?', [id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.RECEPCION_DOCUMENTOS,
        registro_id: id,
        descripcion_resumen: await describirRecepcion(
          conexion,
          recepcion.id_alumno,
          recepcion.id_tipo_documento,
          recepcion.id_ciclo,
        ),
        proceso: PROCESOS_BITACORA.RECEPCION_DOCUMENTOS,
        accion: 'UPDATE',
        datos_anteriores: { estado_registro: 'anulado' },
        datos_nuevos: { estado_registro: 'activo' },
      });
    });
  }
  async obtenerRecepcionesParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaRecepcionParaReporte[]> {
    const query = `SELECT CONCAT(a.nombre, ' ', a.apellido) AS alumno, t.nombre AS documento, r.fecha_recepcion, r.estado
      FROM recepcion_documentos r
      JOIN alumnos a ON a.id_alumno = r.id_alumno
      JOIN tipo_documento t ON t.id_tipo_documento = r.id_tipo_documento
      WHERE r.id_ciclo = ? AND r.activo = 1 AND r.fecha_recepcion BETWEEN ? AND ?
      ORDER BY a.nombre, a.apellido, t.nombre`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
}
