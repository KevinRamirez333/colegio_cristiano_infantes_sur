import { AlumnoRepository } from '../../alumno.repository';
import { Alumno } from '../../domain/alumno';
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
      id_alumno, nombre, apellido, cui, fecha_nacimiento, genero, direccion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM alumnos`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerAlumnoPorId(id: string): Promise<Alumno | null> {
    const query = `SELECT
      id_alumno, nombre, apellido, cui, fecha_nacimiento, genero, direccion,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM alumnos
      WHERE id_alumno = ?`;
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
}
