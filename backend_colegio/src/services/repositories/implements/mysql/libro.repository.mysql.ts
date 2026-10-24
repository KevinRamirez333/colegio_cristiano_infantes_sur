import { LibroRepository } from '../../libro.repository';
import { Libro } from '../../domain/libro';
import { LibroGrado } from '../../domain/libroGrado';
import { HistorialPrecioLibro } from '../../domain/historialPrecioLibro';
import connector from '../../../../common/persistence/persistence.mysql';

export class LibroRepositoryMySQL implements LibroRepository {
  async crearLibro(libro: Libro): Promise<number> {
    const query =
      'insert into libros (nombre, descripcion, monto, existencias, id_editorial) values (?, ?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [
      libro.nombre,
      libro.descripcion,
      libro.monto,
      libro.existencias,
      libro.id_editorial,
    ]);
    return result.insertId;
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
  // Si el monto nuevo es distinto del actual, exige motivo y deja constancia en
  // historial_precio_libro con el monto anterior (mismo patrón que
  // precioInscripcion.repository.mysql.ts -> guardarPrecio). Si el monto no cambió,
  // permite editar nombre/descripción/existencias libremente sin justificar nada.
  async actualizarLibro(
    id: number,
    libro: Libro,
    idUsuario: number,
    motivo: string | null,
    fechaModificacion: string,
  ): Promise<void> {
    const conexion = await connector.getConnection();
    try {
      await conexion.beginTransaction();

      const [filas]: any = await conexion.query('select monto from libros where id_libro = ? for update', [id]);
      const montoAnterior = Number(filas[0].monto);
      const montoNuevo = Number(libro.monto);
      const cambioMonto = montoAnterior !== montoNuevo;

      if (cambioMonto && !motivo?.trim()) {
        throw new Error('Debes indicar el motivo para modificar el monto de un libro');
      }

      await conexion.query(
        'update libros set nombre = ?, descripcion = ?, monto = ?, existencias = ?, id_editorial = ? where id_libro = ?',
        [libro.nombre, libro.descripcion, libro.monto, libro.existencias, libro.id_editorial, id],
      );

      if (cambioMonto) {
        await conexion.query(
          `insert into historial_precio_libro
            (id_libro, id_usuario, monto_anterior, monto_nuevo, motivo, fecha_modificacion)
            values (?, ?, ?, ?, ?, ?)`,
          [id, idUsuario, montoAnterior, montoNuevo, motivo!.trim(), fechaModificacion],
        );
      }

      await conexion.commit();
    } catch (error) {
      await conexion.rollback();
      throw error;
    } finally {
      conexion.release();
    }
  }
  async activarLibro(id: number): Promise<void> {
    const query = 'update libros set estado = 1 where id_libro = ?';
    await connector.query(query, [id]);
  }
  async desactivarLibro(id: number): Promise<void> {
    const query = 'update libros set estado = 0 where id_libro = ?';
    await connector.query(query, [id]);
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
  async asignarGradoALibro(idLibro: number, idGrado: number): Promise<void> {
    const query = `insert into libro_grado (id_libro, id_grado) values (?, ?)
      on duplicate key update estado = 1`;
    await connector.query(query, [idLibro, idGrado]);
  }
  async desactivarGradoDeLibro(idLibro: number, idGrado: number): Promise<void> {
    const query = 'update libro_grado set estado = 0 where id_libro = ? and id_grado = ?';
    await connector.query(query, [idLibro, idGrado]);
  }
  async obtenerHistorialPrecio(idLibro: number): Promise<HistorialPrecioLibro[]> {
    // DATE_FORMAT en vez de devolver la columna DATETIME tal cual: mismo motivo de zona
    // horaria que precioInscripcion.repository.mysql.ts -> obtenerHistorialPrecio.
    const query = `SELECT h.id_historial, h.id_libro, h.id_usuario,
      CONCAT(emp.nombre, ' ', emp.apellido) AS usuario,
      h.monto_anterior, h.monto_nuevo, h.motivo,
      DATE_FORMAT(h.fecha_modificacion, '%Y-%m-%d %H:%i:%s') AS fecha_modificacion
      FROM historial_precio_libro h
      INNER JOIN usuarios u ON u.id_usuario = h.id_usuario
      INNER JOIN empleados emp ON emp.id_empleado = u.id_empleado
      WHERE h.id_libro = ?
      ORDER BY h.fecha_modificacion DESC, h.id_historial DESC`;
    const [rows]: any = await connector.query(query, [idLibro]);
    return rows;
  }
}
