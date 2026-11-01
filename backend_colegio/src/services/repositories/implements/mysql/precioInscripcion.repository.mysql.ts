import { PrecioInscripcionRepository } from '../../precioInscripcion.repository';
import { HistorialPrecioInscripcion, PrecioInscripcionGrado } from '../../domain/precioInscripcion';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeCampoNumerico } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

export class PrecioInscripcionRepositoryMySQL implements PrecioInscripcionRepository {
  async obtenerPreciosPorCiclo(idCiclo: number): Promise<PrecioInscripcionGrado[]> {
    // estado se devuelve como texto ('activo'/'inactivo'), no como boolean: MySQL no
    // tiene un tipo booleano real (TRUE/FALSE son alias de 1/0), así que mysql2
    // entregaría un CASE WHEN...THEN true/false como número (1/0), no como boolean
    // de JS. Mismo patrón que pagos_inscripciones/ciclo_escolar para evitar ese lío.
    const query = `SELECT pi.id_precio_inscripcion, g.id_grado, g.nombre AS grado, ? AS id_ciclo, pi.monto,
      CASE WHEN pi.id_precio_inscripcion IS NULL THEN NULL WHEN pi.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM grados g
      LEFT JOIN precios_inscripcion pi ON pi.id_grado = g.id_grado AND pi.id_ciclo = ?
      WHERE g.estado = 1
      ORDER BY g.id_grado`;
    const [rows]: any = await connector.query(query, [idCiclo, idCiclo]);
    return rows;
  }

  // No toca `estado` a propósito: editar el monto de un precio desactivado no
  // debe reactivarlo solo, son dos acciones distintas (mismo criterio que
  // guardar datos vs. activar/desactivar en el resto del sistema).
  //
  // Reemplaza al viejo guardarPrecio(idGrado) de un solo grado: "aplicar a todo un
  // nivel" desde el modal de creación mandaba una fila por grado, con el MISMO
  // motivo para todos, y como cada llamada solo veía su propio grado no había forma
  // de distinguir "este grado ya tenía otro precio" de "este grado ya tenía
  // exactamente este precio" (falso "cambio" que igual exigía motivo). Con todos los
  // grados en una sola llamada se puede comparar el lote completo contra su estado
  // actual ANTES de escribir nada:
  //   1) una sola consulta trae el precio actual (si existe) de cada grado del lote.
  //   2) se clasifica cada grado: sin fila -> se creará; con fila y mismo monto ->
  //      no hay nada que hacer (no exige motivo, no toca la fila); con fila y monto
  //      distinto -> es la única categoría que de verdad "cambia" un precio.
  //   3) todo se ejecuta en una misma transacción: inserta los que no tenían,
  //      actualiza SOLO los que de verdad cambiaron de monto.
  // En la bitácora queda una fila por cada grado afectado: INSERT para los que no tenían
  // precio y UPDATE (con el mismo motivo del lote) para los que cambiaron de monto.
  async guardarPrecios(
    idGrados: number[],
    idCiclo: number,
    monto: number,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      // Para la descripción de la bitácora: "Inscripción {grado} - Ciclo {año}".
      const [grados]: any = await conexion.query('select id_grado, nombre from grados where id_grado in (?)', [
        idGrados,
      ]);
      const nombrePorGrado = new Map<number, string>(grados.map((grado: any) => [grado.id_grado, grado.nombre]));
      const [ciclos]: any = await conexion.query('select anio from ciclo_escolar where id_ciclo = ?', [idCiclo]);
      const describirPrecio = (idGrado: number) =>
        `Inscripción ${nombrePorGrado.get(idGrado)} - Ciclo ${ciclos[0]?.anio}`;

      // Paso 1: comparar contra el estado actual, en una sola consulta para todo el lote.
      const [filas]: any = await conexion.query(
        'select id_grado, id_precio_inscripcion, monto from precios_inscripcion where id_ciclo = ? and id_grado in (?) for update',
        [idCiclo, idGrados],
      );
      const existentePorGrado = new Map<number, { idPrecioInscripcion: number; montoAnterior: number }>(
        filas.map((fila: any) => [
          fila.id_grado,
          { idPrecioInscripcion: fila.id_precio_inscripcion, montoAnterior: Number(fila.monto) },
        ]),
      );

      // Paso 2: clasificar. Un grado con fila y el mismo monto no entra en ninguna de
      // las dos listas: no hay nada que insertar ni actualizar para él.
      const gradosSinPrecio = idGrados.filter((idGrado) => !existentePorGrado.has(idGrado));
      const gradosConPrecioDistinto = idGrados.filter((idGrado) => {
        const existente = existentePorGrado.get(idGrado);
        return existente !== undefined && existente.montoAnterior !== monto;
      });

      if (gradosConPrecioDistinto.length > 0 && !motivo?.trim()) {
        throw new Error('Debes indicar el motivo para modificar un precio de inscripción ya existente');
      }

      // Paso 3: ejecutar todo en la misma transacción.
      for (const idGrado of gradosSinPrecio) {
        const [resultado]: any = await conexion.query(
          'insert into precios_inscripcion (id_grado, id_ciclo, monto) values (?, ?, ?)',
          [idGrado, idCiclo, monto],
        );
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.PRECIOS_INSCRIPCION,
          registro_id: resultado.insertId,
          descripcion_resumen: describirPrecio(idGrado),
          proceso: PROCESOS_BITACORA.PRECIOS_INSCRIPCION,
          accion: 'INSERT',
          datos_nuevos: { id_grado: idGrado, id_ciclo: idCiclo, monto },
        });
      }

      for (const idGrado of gradosConPrecioDistinto) {
        const existente = existentePorGrado.get(idGrado)!;
        await conexion.query('update precios_inscripcion set monto = ? where id_precio_inscripcion = ?', [
          monto,
          existente.idPrecioInscripcion,
        ]);
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.PRECIOS_INSCRIPCION,
          registro_id: existente.idPrecioInscripcion,
          descripcion_resumen: describirPrecio(idGrado),
          proceso: PROCESOS_BITACORA.PRECIOS_INSCRIPCION,
          accion: 'UPDATE',
          motivo,
          datos_anteriores: { monto: existente.montoAnterior },
          datos_nuevos: { monto },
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

  async cambiarEstado(idPrecioInscripcion: number, activo: boolean, infoAutor: InfoAutorBitacora): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [filas]: any = await conexion.query(
        `select g.nombre as grado, c.anio
         from precios_inscripcion pi
         inner join grados g on g.id_grado = pi.id_grado
         inner join ciclo_escolar c on c.id_ciclo = pi.id_ciclo
         where pi.id_precio_inscripcion = ? for update`,
        [idPrecioInscripcion],
      );
      if (filas.length === 0) {
        throw new ErrorNoEncontrado('Precio de inscripción no encontrado');
      }
      await conexion.query('update precios_inscripcion set estado = ? where id_precio_inscripcion = ?', [
        activo,
        idPrecioInscripcion,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.PRECIOS_INSCRIPCION,
        registro_id: idPrecioInscripcion,
        descripcion_resumen: `Inscripción ${filas[0].grado} - Ciclo ${filas[0].anio}`,
        proceso: PROCESOS_BITACORA.PRECIOS_INSCRIPCION,
        accion: 'UPDATE',
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }

  async obtenerHistorialPrecio(idPrecioInscripcion: number): Promise<HistorialPrecioInscripcion[]> {
    return await obtenerHistorialDeCampoNumerico(TABLAS_BITACORA.PRECIOS_INSCRIPCION, idPrecioInscripcion, 'monto');
  }
}
