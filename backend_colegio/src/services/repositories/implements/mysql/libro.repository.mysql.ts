import type { PoolConnection } from 'mysql2/promise';
import { LibroRepository } from '../../libro.repository';
import { Libro } from '../../domain/libro';
import { LibroGrado } from '../../domain/libroGrado';
import { HistorialPrecioLibro } from '../../domain/historialPrecioLibro';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { obtenerHistorialDeCampoNumerico } from '../../../../common/persistence/bitacora/consultarHistorialBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { capitalizarTexto } from '../../../../common/utils/capitalizarTexto';
import { TipoMovimientoExistencia } from '../../domain/movimientoExistencia';
import { ErrorConflicto } from '../../../../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

export class LibroRepositoryMySQL implements LibroRepository {
  async crearLibro(libro: Libro, infoAutor: InfoAutorBitacora): Promise<number> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [result]: any = await conexion.query(
        'insert into libros (nombre, descripcion, monto, existencias, id_editorial) values (?, ?, ?, ?, ?)',
        [libro.nombre, libro.descripcion, libro.monto, libro.existencias, libro.id_editorial],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.LIBROS,
        registro_id: result.insertId,
        descripcion_resumen: libro.nombre,
        proceso: PROCESOS_BITACORA.LIBROS,
        accion: 'INSERT',
        datos_nuevos: {
          nombre: libro.nombre,
          descripcion: libro.descripcion ?? null,
          monto: Number(libro.monto),
          existencias: libro.existencias,
          id_editorial: libro.id_editorial,
        },
      });
      await conexion.commit();
      return result.insertId;
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async obtenerLibros(): Promise<Libro[]> {
    const query = `SELECT l.id_libro, l.nombre, l.descripcion, l.monto, l.existencias,
      l.id_editorial, e.nombre AS editorial,
      CASE WHEN l.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM libros l
      INNER JOIN editorial_libro e ON e.id_editorial = l.id_editorial`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerLibroPorId(id: number): Promise<Libro | null> {
    const query = `SELECT l.id_libro, l.nombre, l.descripcion, l.monto, l.existencias,
      l.id_editorial, e.nombre AS editorial,
      CASE WHEN l.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM libros l
      INNER JOIN editorial_libro e ON e.id_editorial = l.id_editorial
      WHERE l.id_libro = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Libro;
  }
  async obtenerLibroPorNombre(nombre: string): Promise<Libro | null> {
    const query = `SELECT l.id_libro, l.nombre, l.descripcion, l.monto, l.existencias,
      l.id_editorial, e.nombre AS editorial,
      CASE WHEN l.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM libros l
      INNER JOIN editorial_libro e ON e.id_editorial = l.id_editorial
      WHERE l.nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Libro;
  }
  // Audita solo los campos que cambiaron. Si el monto cambia, exige motivo; si solo cambian
  // nombre/descripción/editorial, se permite sin justificar (motivo opcional). Las existencias NO
  // se tocan aquí: solo cambian con registrarMovimiento (entradas y salidas, siempre con motivo).
  async actualizarLibro(id: number, libro: Libro, infoAutor: InfoAutorBitacora, motivo: string | null): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query(
        'select nombre, descripcion, monto, id_editorial from libros where id_libro = ? for update',
        [id],
      );
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { ...filas[0], monto: Number(filas[0].monto) },
        {
          nombre: libro.nombre,
          descripcion: libro.descripcion,
          monto: Number(libro.monto),
          id_editorial: libro.id_editorial,
        },
      );

      if ('monto' in datosNuevos && !motivo?.trim()) {
        throw new Error('Debes indicar el motivo para modificar el monto de un libro');
      }

      await conexion.query(
        'update libros set nombre = ?, descripcion = ?, monto = ?, id_editorial = ? where id_libro = ?',
        [libro.nombre, libro.descripcion, libro.monto, libro.id_editorial, id],
      );

      if (huboCambios) {
        await registrarBitacoraEnTransaccion(conexion, {
          ...infoAutor,
          tabla_afectada: TABLAS_BITACORA.LIBROS,
          registro_id: id,
          descripcion_resumen: libro.nombre,
          proceso: PROCESOS_BITACORA.LIBROS,
          accion: 'UPDATE',
          motivo,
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
  // Un movimiento de inventario suma (entrada) o resta (salida) una cantidad a la existencia, y
  // siempre lleva motivo. La nueva existencia se calcula dentro de la transacción y con la fila
  // bloqueada, para que dos movimientos (o una venta) simultáneos no se pisen.
  async registrarMovimiento(
    id: number,
    tipo: TipoMovimientoExistencia,
    cantidad: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [filas]: any = await conexion.query(
        'select nombre, existencias from libros where id_libro = ? for update',
        [id],
      );
      if (filas.length === 0) {
        throw new ErrorNoEncontrado('Libro no encontrado');
      }
      const existenciaAnterior = Number(filas[0].existencias);
      const existenciaNueva = tipo === 'entrada' ? existenciaAnterior + cantidad : existenciaAnterior - cantidad;
      if (existenciaNueva < 0) {
        throw new ErrorConflicto(`No se puede sacar ${cantidad}: solo hay ${existenciaAnterior} en existencia`);
      }
      await conexion.query('update libros set existencias = ? where id_libro = ?', [existenciaNueva, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.LIBROS,
        registro_id: id,
        descripcion_resumen: capitalizarTexto(filas[0].nombre),
        proceso: PROCESOS_BITACORA.LIBROS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { existencias: existenciaAnterior },
        datos_nuevos: {
          existencias: existenciaNueva,
          movimiento: tipo === 'entrada' ? 'Entrada' : 'Salida',
          cantidad,
        },
      });
    });
  }
  async activarLibro(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstadoLibro(id, true, infoAutor);
  }
  async desactivarLibro(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstadoLibro(id, false, infoAutor);
  }
  private async cambiarEstadoLibro(id: number, activo: boolean, infoAutor: InfoAutorBitacora): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [filas]: any = await conexion.query('select nombre from libros where id_libro = ? for update', [id]);
      await conexion.query('update libros set estado = ? where id_libro = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.LIBROS,
        registro_id: id,
        descripcion_resumen: filas[0].nombre,
        proceso: PROCESOS_BITACORA.LIBROS,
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
  async obtenerGradosDeLibro(idLibro: number): Promise<LibroGrado[]> {
    const query = `SELECT g.id_grado, g.nombre,
      CASE WHEN lg.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM libro_grado lg
      INNER JOIN grados g ON lg.id_grado = g.id_grado
      WHERE lg.id_libro = ?`;
    const [rows]: any = await connector.query(query, [idLibro]);
    return rows;
  }
  // Asignar un grado a un libro es un INSERT la primera vez y un UPDATE (inactivo -> activo)
  // si el vínculo ya existía desactivado. Si ya estaba activo no cambia nada y no se audita.
  async asignarGradoALibro(idLibro: number, idGrado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [vinculos]: any = await conexion.query(
        'select estado from libro_grado where id_libro = ? and id_grado = ? for update',
        [idLibro, idGrado],
      );
      const vinculoExistente = vinculos.length > 0;
      if (vinculoExistente && vinculos[0].estado) {
        await conexion.commit();
        return;
      }

      await conexion.query(
        `insert into libro_grado (id_libro, id_grado) values (?, ?)
         on duplicate key update estado = 1`,
        [idLibro, idGrado],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.LIBRO_GRADO,
        registro_id: `${idLibro}-${idGrado}`,
        descripcion_resumen: await this.describirVinculoLibroGrado(conexion, idLibro, idGrado),
        proceso: PROCESOS_BITACORA.LIBROS,
        accion: vinculoExistente ? 'UPDATE' : 'INSERT',
        datos_anteriores: vinculoExistente ? { estado: 'inactivo' } : null,
        datos_nuevos: { estado: 'activo' },
      });
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async desactivarGradoDeLibro(idLibro: number, idGrado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();
      const [vinculos]: any = await conexion.query(
        'select estado from libro_grado where id_libro = ? and id_grado = ? for update',
        [idLibro, idGrado],
      );
      if (vinculos.length === 0 || !vinculos[0].estado) {
        await conexion.commit();
        return;
      }

      await conexion.query('update libro_grado set estado = 0 where id_libro = ? and id_grado = ?', [
        idLibro,
        idGrado,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.LIBRO_GRADO,
        registro_id: `${idLibro}-${idGrado}`,
        descripcion_resumen: await this.describirVinculoLibroGrado(conexion, idLibro, idGrado),
        proceso: PROCESOS_BITACORA.LIBROS,
        accion: 'UPDATE',
        datos_anteriores: { estado: 'activo' },
        datos_nuevos: { estado: 'inactivo' },
      });
      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  // Texto para la bitácora: "Nombre del libro - Grado X".
  private async describirVinculoLibroGrado(
    conexion: PoolConnection,
    idLibro: number,
    idGrado: number,
  ): Promise<string> {
    const [filas]: any = await conexion.query(
      `select l.nombre as libro, g.nombre as grado
       from libros l, grados g where l.id_libro = ? and g.id_grado = ?`,
      [idLibro, idGrado],
    );
    return `${filas[0].libro} - ${filas[0].grado}`;
  }
  async obtenerHistorialPrecio(idLibro: number): Promise<HistorialPrecioLibro[]> {
    return await obtenerHistorialDeCampoNumerico(TABLAS_BITACORA.LIBROS, idLibro, 'monto');
  }
}
