import { AlumnoRepository, AlumnoSelector } from '../../alumno.repository';
import { Alumno } from '../../domain/alumno';
import { EncargadoDeAlumno } from '../../domain/encargadoDeAlumno';
import connector from '../../../../common/persistence/persistence.mysql';

export class AlumnoRepositoryMySQL implements AlumnoRepository {
  async crearAlumno(alumno: Alumno): Promise<string> {
    const query = `insert into alumnos
      (id_alumno, nombre, apellido, cui, fecha_nacimiento, genero, direccion)
      values (?, ?, ?, ?, ?, ?, ?)`;
    const values = [
      alumno.id_alumno,
      alumno.nombre,
      alumno.apellido,
      alumno.cui ?? null,
      alumno.fecha_nacimiento ?? null,
      alumno.genero ?? null,
      alumno.direccion ?? null,
    ];
    await connector.query(query, values);
    return alumno.id_alumno;
  }
  async obtenerAlumnos(): Promise<Alumno[]> {
    const query = `SELECT
      a.id_alumno, a.nombre, a.apellido, a.cui, a.fecha_nacimiento, a.genero, a.direccion,
      CASE WHEN a.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      (SELECT GROUP_CONCAT(CONCAT(e.nombre, ' ', e.apellido) SEPARATOR ', ')
       FROM alumno_encargado ae JOIN encargados e ON e.id_encargado = ae.id_encargado
       WHERE ae.id_alumno = a.id_alumno AND ae.estado = 1) AS encargados
      FROM alumnos a`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerAlumnosSelector(): Promise<AlumnoSelector[]> {
    const query = `SELECT id_alumno, nombre, apellido
      FROM alumnos
      WHERE estado = 1
      ORDER BY nombre, apellido`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerAlumnoPorId(id: string): Promise<Alumno | null> {
    const query = `SELECT
      a.id_alumno, a.nombre, a.apellido, a.cui, a.fecha_nacimiento, a.genero, a.direccion,
      CASE WHEN a.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado,
      (SELECT GROUP_CONCAT(CONCAT(e.nombre, ' ', e.apellido) SEPARATOR ', ')
       FROM alumno_encargado ae JOIN encargados e ON e.id_encargado = ae.id_encargado
       WHERE ae.id_alumno = a.id_alumno AND ae.estado = 1) AS encargados
      FROM alumnos a
      WHERE a.id_alumno = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Alumno;
  }
  async desactivarAlumno(id: string): Promise<void> {
    const query = 'update alumnos set estado = 0 where id_alumno = ?';
    await connector.query(query, [id]);
  }
  async activarAlumno(id: string): Promise<void> {
    const query = 'update alumnos set estado = 1 where id_alumno = ?';
    await connector.query(query, [id]);
  }
  async actualizarAlumno(id: string, alumno: Alumno): Promise<void> {
    const query = `update alumnos set
      nombre = ?, apellido = ?, cui = ?, fecha_nacimiento = ?, genero = ?, direccion = ?
      where id_alumno = ?`;
    const values = [
      alumno.nombre,
      alumno.apellido,
      alumno.cui ?? null,
      alumno.fecha_nacimiento ?? null,
      alumno.genero ?? null,
      alumno.direccion ?? null,
      id,
    ];
    await connector.query(query, values);
  }
  async obtenerEncargadosDeAlumno(idAlumno: string): Promise<EncargadoDeAlumno[]> {
    const query = `SELECT e.id_encargado, e.nombre, e.apellido, e.telefono,
      CASE WHEN ae.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM alumno_encargado ae
      INNER JOIN encargados e ON e.id_encargado = ae.id_encargado
      WHERE ae.id_alumno = ?`;
    const [rows]: any = await connector.query(query, [idAlumno]);
    return rows;
  }
  async vincularEncargadoAAlumno(idAlumno: string, idEncargado: number): Promise<void> {
    const query = `insert into alumno_encargado (id_alumno, id_encargado, estado) values (?, ?, 1)
      on duplicate key update estado = 1`;
    await connector.query(query, [idAlumno, idEncargado]);
  }
  async desvincularEncargadoDeAlumno(idAlumno: string, idEncargado: number): Promise<void> {
    const query = 'update alumno_encargado set estado = 0 where id_alumno = ? and id_encargado = ?';
    await connector.query(query, [idAlumno, idEncargado]);
  }
}
