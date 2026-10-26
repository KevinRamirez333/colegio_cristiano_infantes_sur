import { CalificacionRepository, NotaParaGuardar } from '../../calificacion.repository';
import { Calificacion } from '../../domain/calificacion';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';

export class CalificacionRepositoryMySQL implements CalificacionRepository {
  async obtenerNotasDeInscripcion(idInscripcion: number): Promise<Calificacion[]> {
    const query = `SELECT id_calificacion, id_inscripcion, id_materia, bimestre, nota
      FROM calificaciones WHERE id_inscripcion = ?`;
    const [rows]: any = await connector.query(query, [idInscripcion]);
    // mysql2 devuelve las columnas DECIMAL como string (ej. "85.50"), no como number, a
    // menos que se configure decimalNumbers en el connector. Sin esta conversión, sumar
    // varias notas con + concatena texto en vez de sumar (ej. "80.00" + "90.00" en un
    // reduce da "80.0090.00"), lo que rompe cualquier cálculo aritmético downstream (el
    // promedio de la boleta, por ejemplo) en cuanto hay 2+ notas.
    return rows.map((row: any) => ({ ...row, nota: Number(row.nota) }));
  }
  async guardarNotasEnLote(notas: NotaParaGuardar[], infoAutor: InfoAutorBitacora): Promise<void> {
    if (notas.length === 0) {
      return;
    }
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      for (const nota of notas) {
        const [filasExistentes]: any = await conexion.query(
          `select id_calificacion, nota from calificaciones
           where id_inscripcion = ? and id_materia = ? and bimestre = ? for update`,
          [nota.id_inscripcion, nota.id_materia, nota.bimestre],
        );

        // Primera captura: se guarda sin motivo.
        if (filasExistentes.length === 0) {
          const [resultado]: any = await conexion.query(
            'insert into calificaciones (id_inscripcion, id_materia, bimestre, nota) values (?, ?, ?, ?)',
            [nota.id_inscripcion, nota.id_materia, nota.bimestre, nota.nota],
          );
          await registrarBitacoraEnTransaccion(conexion, {
            ...infoAutor,
            tabla_afectada: TABLAS_BITACORA.CALIFICACIONES,
            registro_id: resultado.insertId,
            descripcion_resumen: nota.descripcion_resumen,
            proceso: PROCESOS_BITACORA.CALIFICACIONES,
            accion: 'INSERT',
            datos_nuevos: { nota: nota.nota },
          });
          continue;
        }

        // Modificación: solo se escribe y audita si la nota realmente cambió.
        const notaExistente = filasExistentes[0];
        const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
          { nota: Number(notaExistente.nota) },
          { nota: nota.nota },
        );
        if (!huboCambios) {
          continue;
        }
        if (!nota.motivo?.trim()) {
          throw new Error('Debes indicar el motivo para modificar una nota ya registrada');
        }
        await conexion.query('update calificaciones set nota = ? where id_calificacion = ?', [
          nota.nota,
          notaExistente.id_calificacion,
        ]);
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.CALIFICACIONES,
          registro_id: notaExistente.id_calificacion,
          descripcion_resumen: nota.descripcion_resumen,
          proceso: PROCESOS_BITACORA.CALIFICACIONES,
          accion: 'UPDATE',
          motivo: nota.motivo,
          datos_anteriores: datosAnteriores,
          datos_nuevos: datosNuevos,
        });
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
}
