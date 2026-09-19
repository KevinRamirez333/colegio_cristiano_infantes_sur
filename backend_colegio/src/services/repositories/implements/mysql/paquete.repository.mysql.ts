import { PaqueteRepository } from '../../paquete.repository';
import { Paquete } from '../../domain/paquete';
import { PaqueteLibro } from '../../domain/paqueteLibro';
import { FilaContenidoPaquete } from '../../../interfaces/reportes/reportesAdministrativos/reportesPaquetes/catalogoPaquetes/datosReporteCatalogoPaquetes';
import connector from '../../../../common/persistence/persistence.mysql';

export class PaqueteRepositoryMySQL implements PaqueteRepository {
  async crearPaquete(paquete: Paquete): Promise<number> {
    const query = 'insert into paquetes (id_grado, nombre, descripcion) values (?, ?, ?)';
    const [result]: any = await connector.query(query, [
      paquete.id_grado,
      paquete.nombre,
      paquete.descripcion,
    ]);
    return result.insertId;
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
  async actualizarPaquete(id: number, paquete: Paquete): Promise<void> {
    const query = 'update paquetes set id_grado = ?, nombre = ?, descripcion = ? where id_paquete = ?';
    await connector.query(query, [paquete.id_grado, paquete.nombre, paquete.descripcion, id]);
  }
  async activarPaquete(id: number): Promise<void> {
    const query = 'update paquetes set estado = 1 where id_paquete = ?';
    await connector.query(query, [id]);
  }
  async desactivarPaquete(id: number): Promise<void> {
    const query = 'update paquetes set estado = 0 where id_paquete = ?';
    await connector.query(query, [id]);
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
  async asignarLibroAPaquete(idPaquete: number, idLibro: number): Promise<void> {
    const query = `insert into paquete_libros (id_paquete, id_libro) values (?, ?)
      on duplicate key update estado = 1`;
    await connector.query(query, [idPaquete, idLibro]);
  }
  async desactivarLibroDePaquete(idPaquete: number, idLibro: number): Promise<void> {
    const query = 'update paquete_libros set estado = 0 where id_paquete = ? and id_libro = ?';
    await connector.query(query, [idPaquete, idLibro]);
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
