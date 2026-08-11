import { LibroRepository } from '../../libro.repository';
import { Libro } from '../../domain/libro';
import { LibroGrado } from '../../domain/libroGrado';
import connector from '../../../../common/persistence/persistence.mysql';

export class LibroRepositoryMySQL implements LibroRepository {
  async crearLibro(libro: Libro): Promise<number> {
    const query = 'insert into libros (nombre, descripcion, monto, existencias) values (?, ?, ?, ?)';
    const [result]: any = await connector.query(query, [libro.nombre, libro.descripcion, libro.monto, libro.existencias]);
    return result.insertId;
  }
  async obtenerLibros(): Promise<Libro[]> {
    const query = `SELECT id_libro, nombre, descripcion, monto, existencias,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM libros`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerLibroPorId(id: number): Promise<Libro | null> {
    const query = `SELECT id_libro, nombre, descripcion, monto, existencias,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM libros WHERE id_libro = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Libro;
  }
  async obtenerLibroPorNombre(nombre: string): Promise<Libro | null> {
    const query = `SELECT id_libro, nombre, descripcion, monto, existencias,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM libros WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Libro;
  }
  async actualizarLibro(id: number, libro: Libro): Promise<void> {
    const query = 'update libros set nombre = ?, descripcion = ?, monto = ?, existencias = ? where id_libro = ?';
    await connector.query(query, [libro.nombre, libro.descripcion, libro.monto, libro.existencias, id]);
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
}
