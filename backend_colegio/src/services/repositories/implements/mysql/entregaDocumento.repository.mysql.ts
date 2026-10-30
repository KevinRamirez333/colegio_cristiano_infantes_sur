import {
  EntregaDocumentoFiltros,
  EntregaDocumentoRepository,
  FilaEntregaParaReporte,
} from '../../entregaDocumento.repository';
import { EntregaDocumento } from '../../domain/entregaDocumento';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';

interface EntregaParaBitacora {
  id_alumno: string;
  id_tipo_documento: number;
  id_ciclo: number;
  estado: 'pendiente' | 'entregado' | 'incompleto';
  fecha_entrega: string | null;
  activo: number;
}

// Lee la entrega con la fecha ya formateada (así no hay cambios falsos al compararla con lo que
// envía el formulario) y bloquea su fila hasta que termine la transacción.
async function leerEntregaParaBitacora(conexion: PoolConnection, id: number): Promise<EntregaParaBitacora> {
  const [filas]: any = await conexion.query(
    `select id_alumno, id_tipo_documento, id_ciclo, estado,
       DATE_FORMAT(fecha_entrega, '%Y-%m-%d') as fecha_entrega, activo
     from entrega_documentos where id_entrega = ? for update`,
    [id],
  );
  if (filas.length === 0) {
    throw new Error('Entrega no encontrada');
  }
  return filas[0] as EntregaParaBitacora;
}

// "Alumno - Documento - Ciclo año"
async function describirEntrega(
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

export class EntregaDocumentoRepositoryMySQL implements EntregaDocumentoRepository {
  async crearEntrega(entrega: EntregaDocumento, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query(
        'insert into entrega_documentos (id_alumno, id_tipo_documento, id_ciclo, id_empleado, id_encargado, fecha_entrega) values (?, ?, ?, ?, ?, ?)',
        [
          entrega.id_alumno,
          entrega.id_tipo_documento,
          entrega.id_ciclo,
          entrega.id_empleado,
          entrega.id_encargado,
          entrega.fecha_entrega,
        ],
      );
      const id = result.insertId as number;
      const guardada = await leerEntregaParaBitacora(conexion, id);
      const [personas]: any = await conexion.query(
        `select concat(emp.nombre, ' ', emp.apellido) as entregado_por, concat(enc.nombre, ' ', enc.apellido) as encargado
         from empleados emp, encargados enc
         where emp.id_empleado = ? and enc.id_encargado = ?`,
        [entrega.id_empleado, entrega.id_encargado],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ENTREGA_DOCUMENTOS,
        registro_id: id,
        descripcion_resumen: await describirEntrega(
          conexion,
          entrega.id_alumno,
          entrega.id_tipo_documento,
          entrega.id_ciclo,
        ),
        proceso: PROCESOS_BITACORA.ENTREGA_DOCUMENTOS,
        accion: 'INSERT',
        datos_nuevos: {
          estado: guardada.estado,
          fecha_entrega: guardada.fecha_entrega,
          entregado_por: personas[0]?.entregado_por ?? null,
          encargado: personas[0]?.encargado ?? null,
        },
      });
      return id;
    });
  }
  async obtenerEntregas(filtros?: EntregaDocumentoFiltros): Promise<EntregaDocumento[]> {
    let query = `SELECT e.id_entrega, e.id_alumno, e.id_tipo_documento, e.id_ciclo, e.id_empleado, e.id_encargado,
      e.fecha_entrega, e.estado,
      CASE WHEN e.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido,
      emp.nombre AS nombre_empleado, emp.apellido AS apellido_empleado
      FROM entrega_documentos e
      JOIN alumnos a ON a.id_alumno = e.id_alumno
      JOIN empleados emp ON emp.id_empleado = e.id_empleado`;
    const condiciones: string[] = [];
    const params: any[] = [];
    if (filtros?.id_alumno) {
      condiciones.push('e.id_alumno = ?');
      params.push(filtros.id_alumno);
    }
    if (filtros?.id_ciclo) {
      condiciones.push('e.id_ciclo = ?');
      params.push(filtros.id_ciclo);
    }
    if (condiciones.length > 0) {
      query += ' WHERE ' + condiciones.join(' AND ');
    }
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
  async obtenerEntregaPorId(id: number): Promise<EntregaDocumento | null> {
    const query = `SELECT e.id_entrega, e.id_alumno, e.id_tipo_documento, e.id_ciclo, e.id_empleado, e.id_encargado,
      e.fecha_entrega, e.estado,
      CASE WHEN e.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido,
      emp.nombre AS nombre_empleado, emp.apellido AS apellido_empleado
      FROM entrega_documentos e
      JOIN alumnos a ON a.id_alumno = e.id_alumno
      JOIN empleados emp ON emp.id_empleado = e.id_empleado
      WHERE e.id_entrega = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as EntregaDocumento;
  }
  async obtenerEntregaPorAlumnoTipoDocumentoCiclo(
    id_alumno: string,
    id_tipo_documento: number,
    id_ciclo: number,
  ): Promise<EntregaDocumento | null> {
    const query = `SELECT e.id_entrega, e.id_alumno, e.id_tipo_documento, e.id_ciclo, e.id_empleado, e.id_encargado,
      e.fecha_entrega, e.estado,
      CASE WHEN e.activo = 1 THEN 'activo' ELSE 'inactivo' END AS estadoRegistro,
      a.nombre, a.apellido
      FROM entrega_documentos e
      JOIN alumnos a ON a.id_alumno = e.id_alumno
      WHERE e.id_alumno = ? AND e.id_tipo_documento = ? AND e.id_ciclo = ? AND e.activo = 1`;
    const [rows]: any = await connector.query(query, [id_alumno, id_tipo_documento, id_ciclo]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as EntregaDocumento;
  }
  async editarEntrega(id: number, entrega: EntregaDocumento, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerEntregaParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { estado: actual.estado, fecha_entrega: actual.fecha_entrega },
        { estado: entrega.estado, fecha_entrega: entrega.fecha_entrega ?? null },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update entrega_documentos set estado = ?, fecha_entrega = ? where id_entrega = ?', [
        entrega.estado,
        entrega.fecha_entrega ?? null,
        id,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ENTREGA_DOCUMENTOS,
        registro_id: id,
        descripcion_resumen: await describirEntrega(
          conexion,
          actual.id_alumno,
          actual.id_tipo_documento,
          actual.id_ciclo,
        ),
        proceso: PROCESOS_BITACORA.ENTREGA_DOCUMENTOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async anularEntrega(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const entrega = await leerEntregaParaBitacora(conexion, id);
      // Si ya está anulada no hay nada que cambiar ni que registrar.
      if (!Boolean(entrega.activo)) {
        return;
      }
      await conexion.query('update entrega_documentos set activo = 0 where id_entrega = ?', [id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ENTREGA_DOCUMENTOS,
        registro_id: id,
        descripcion_resumen: await describirEntrega(
          conexion,
          entrega.id_alumno,
          entrega.id_tipo_documento,
          entrega.id_ciclo,
        ),
        proceso: PROCESOS_BITACORA.ENTREGA_DOCUMENTOS,
        accion: 'ANULACION',
        motivo,
        datos_anteriores: { estado_registro: 'activo' },
        datos_nuevos: { estado_registro: 'anulado' },
      });
    });
  }
  // Reactivar una entrega anulada no pide motivo (acción de bajo riesgo).
  async activarEntrega(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const entrega = await leerEntregaParaBitacora(conexion, id);
      // Si ya está activa no hay nada que cambiar ni que registrar.
      if (Boolean(entrega.activo)) {
        return;
      }
      await conexion.query('update entrega_documentos set activo = 1 where id_entrega = ?', [id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ENTREGA_DOCUMENTOS,
        registro_id: id,
        descripcion_resumen: await describirEntrega(
          conexion,
          entrega.id_alumno,
          entrega.id_tipo_documento,
          entrega.id_ciclo,
        ),
        proceso: PROCESOS_BITACORA.ENTREGA_DOCUMENTOS,
        accion: 'UPDATE',
        datos_anteriores: { estado_registro: 'anulado' },
        datos_nuevos: { estado_registro: 'activo' },
      });
    });
  }
  async obtenerEntregasParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaEntregaParaReporte[]> {
    const query = `SELECT
      CONCAT(emp.nombre, ' ', emp.apellido) AS entregado_por,
      CONCAT(a.nombre, ' ', a.apellido) AS alumno,
      CONCAT(enc.nombre, ' ', enc.apellido) AS encargado,
      t.nombre AS documento, e.fecha_entrega, e.estado
      FROM entrega_documentos e
      JOIN alumnos a ON a.id_alumno = e.id_alumno
      JOIN tipo_documento t ON t.id_tipo_documento = e.id_tipo_documento
      JOIN empleados emp ON emp.id_empleado = e.id_empleado
      JOIN encargados enc ON enc.id_encargado = e.id_encargado
      WHERE e.id_ciclo = ? AND e.activo = 1 AND e.fecha_entrega BETWEEN ? AND ?
      ORDER BY a.nombre, a.apellido, t.nombre`;
    const [rows]: any = await connector.query(query, [idCiclo, fechaInicio, fechaFin]);
    return rows;
  }
}
