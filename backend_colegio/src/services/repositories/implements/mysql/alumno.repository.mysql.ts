import { AlumnoRepository, AlumnoSelector, ResultadoActivacionAlumno } from '../../alumno.repository';
import {
  desactivarInscripcionDeAlumnoEnCicloActivo,
  tieneInscripcionInactivaEnCicloActivo,
} from './inscripcion.repository.mysql';
import { Alumno } from '../../domain/alumno';
import { EncargadoDeAlumno } from '../../domain/encargadoDeAlumno';
import type { PoolConnection } from 'mysql2/promise';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface AlumnoParaBitacora {
  nombre: string;
  apellido: string;
  cui: string | null;
  fecha_nacimiento: string | null;
  genero: string | null;
  direccion: string | null;
  estado: number;
}

// Lee los datos del alumno necesarios para armar la bitácora y bloquea su fila hasta que
// termine la transacción. La fecha se lee ya formateada para no generar cambios falsos.
async function leerAlumnoParaBitacora(conexion: PoolConnection, id: string): Promise<AlumnoParaBitacora> {
  const [filas]: any = await conexion.query(
    `select nombre, apellido, cui, DATE_FORMAT(fecha_nacimiento, '%Y-%m-%d') as fecha_nacimiento,
      genero, direccion, estado
     from alumnos where id_alumno = ? for update`,
    [id],
  );
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Estudiante no encontrado');
  }
  return filas[0] as AlumnoParaBitacora;
}

function describirAlumno(nombre: string, apellido: string, id: string): string {
  return `${nombre} ${apellido} - ${id}`;
}

function describirVinculo(
  alumno: { nombre: string; apellido: string },
  idAlumno: string,
  encargado: { nombre: string; apellido: string },
): string {
  return `Vinculación de encargado - Alumno ${describirAlumno(alumno.nombre, alumno.apellido, idAlumno)} - Encargado ${encargado.nombre} ${encargado.apellido}`;
}

export class AlumnoRepositoryMySQL implements AlumnoRepository {
  async crearAlumno(alumno: Alumno, infoAutor: InfoAutorBitacora): Promise<string> {
    return await ejecutarEnTransaccion(async (conexion) => {
      await conexion.query(
        `insert into alumnos
          (id_alumno, nombre, apellido, cui, fecha_nacimiento, genero, direccion)
          values (?, ?, ?, ?, ?, ?, ?)`,
        [
          alumno.id_alumno,
          alumno.nombre,
          alumno.apellido,
          alumno.cui ?? null,
          alumno.fecha_nacimiento ?? null,
          alumno.genero ?? null,
          alumno.direccion ?? null,
        ],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ALUMNOS,
        registro_id: alumno.id_alumno,
        descripcion_resumen: describirAlumno(alumno.nombre, alumno.apellido, alumno.id_alumno),
        proceso: PROCESOS_BITACORA.ALUMNOS,
        accion: 'INSERT',
        datos_nuevos: {
          nombre: alumno.nombre,
          apellido: alumno.apellido,
          cui: alumno.cui ?? null,
          fecha_nacimiento: alumno.fecha_nacimiento ?? null,
          genero: alumno.genero ?? null,
          direccion: alumno.direccion ?? null,
        },
      });
      return alumno.id_alumno;
    });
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
  async desactivarAlumno(id: string, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  async activarAlumno(id: string, infoAutor: InfoAutorBitacora, motivo: string): Promise<ResultadoActivacionAlumno> {
    return await this.cambiarEstado(id, true, infoAutor, motivo);
  }
  // Al desactivar también se da de baja la inscripción del ciclo activo (mismo motivo). Al activar
  // la inscripción NO se reactiva sola: solo se informa si el alumno tiene una inactiva.
  private async cambiarEstado(
    id: string,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<ResultadoActivacionAlumno> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const alumno = await leerAlumnoParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(alumno.estado) === activo) {
        return { inscripcion_inactiva: false };
      }
      await conexion.query('update alumnos set estado = ? where id_alumno = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ALUMNOS,
        registro_id: id,
        descripcion_resumen: describirAlumno(alumno.nombre, alumno.apellido, id),
        proceso: PROCESOS_BITACORA.ALUMNOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
      if (activo) {
        return { inscripcion_inactiva: await tieneInscripcionInactivaEnCicloActivo(conexion, id) };
      }
      await desactivarInscripcionDeAlumnoEnCicloActivo(conexion, id, infoAutor, motivo);
      return { inscripcion_inactiva: false };
    });
  }
  async actualizarAlumno(id: string, alumno: Alumno, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerAlumnoParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        {
          nombre: actual.nombre,
          apellido: actual.apellido,
          cui: actual.cui,
          fecha_nacimiento: actual.fecha_nacimiento,
          genero: actual.genero,
          direccion: actual.direccion,
        },
        {
          nombre: alumno.nombre,
          apellido: alumno.apellido,
          cui: alumno.cui ?? null,
          fecha_nacimiento: alumno.fecha_nacimiento ?? null,
          genero: alumno.genero ?? null,
          direccion: alumno.direccion ?? null,
        },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query(
        `update alumnos set
          nombre = ?, apellido = ?, cui = ?, fecha_nacimiento = ?, genero = ?, direccion = ?
          where id_alumno = ?`,
        [
          alumno.nombre,
          alumno.apellido,
          alumno.cui ?? null,
          alumno.fecha_nacimiento ?? null,
          alumno.genero ?? null,
          alumno.direccion ?? null,
          id,
        ],
      );
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ALUMNOS,
        registro_id: id,
        descripcion_resumen: describirAlumno(actual.nombre, actual.apellido, id),
        proceso: PROCESOS_BITACORA.ALUMNOS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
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
  async vincularEncargadoAAlumno(idAlumno: string, idEncargado: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const alumno = await leerAlumnoParaBitacora(conexion, idAlumno);
      const [encargados]: any = await conexion.query(
        'select nombre, apellido from encargados where id_encargado = ?',
        [idEncargado],
      );
      if (encargados.length === 0) {
        throw new ErrorNoEncontrado('Encargado no encontrado');
      }
      const [vinculos]: any = await conexion.query(
        'select estado from alumno_encargado where id_alumno = ? and id_encargado = ? for update',
        [idAlumno, idEncargado],
      );
      const yaExiste = vinculos.length > 0;
      // Ya vinculado y activo: no hay nada que cambiar ni que registrar.
      if (yaExiste && Boolean(vinculos[0].estado)) {
        return;
      }
      if (yaExiste) {
        await conexion.query('update alumno_encargado set estado = 1 where id_alumno = ? and id_encargado = ?', [
          idAlumno,
          idEncargado,
        ]);
      } else {
        await conexion.query('insert into alumno_encargado (id_alumno, id_encargado, estado) values (?, ?, 1)', [
          idAlumno,
          idEncargado,
        ]);
      }
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ALUMNO_ENCARGADO,
        registro_id: `${idAlumno}-${idEncargado}`,
        descripcion_resumen: describirVinculo(alumno, idAlumno, encargados[0]),
        proceso: PROCESOS_BITACORA.ALUMNOS,
        accion: yaExiste ? 'UPDATE' : 'INSERT',
        datos_anteriores: yaExiste ? { estado: 'inactivo' } : null,
        datos_nuevos: yaExiste ? { estado: 'activo' } : { id_alumno: idAlumno, id_encargado: idEncargado },
      });
    });
  }
  async desvincularEncargadoDeAlumno(
    idAlumno: string,
    idEncargado: number,
    infoAutor: InfoAutorBitacora,
    motivo: string,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const [vinculos]: any = await conexion.query(
        `select a.nombre as alumno_nombre, a.apellido as alumno_apellido,
          e.nombre as encargado_nombre, e.apellido as encargado_apellido, ae.estado
         from alumno_encargado ae
         inner join alumnos a on a.id_alumno = ae.id_alumno
         inner join encargados e on e.id_encargado = ae.id_encargado
         where ae.id_alumno = ? and ae.id_encargado = ? for update`,
        [idAlumno, idEncargado],
      );
      if (vinculos.length === 0) {
        throw new Error('El encargado no está vinculado a este estudiante');
      }
      const vinculo = vinculos[0];
      // Ya desvinculado: no hay nada que cambiar ni que registrar.
      if (!Boolean(vinculo.estado)) {
        return;
      }
      await conexion.query('update alumno_encargado set estado = 0 where id_alumno = ? and id_encargado = ?', [
        idAlumno,
        idEncargado,
      ]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.ALUMNO_ENCARGADO,
        registro_id: `${idAlumno}-${idEncargado}`,
        descripcion_resumen: describirVinculo(
          { nombre: vinculo.alumno_nombre, apellido: vinculo.alumno_apellido },
          idAlumno,
          { nombre: vinculo.encargado_nombre, apellido: vinculo.encargado_apellido },
        ),
        proceso: PROCESOS_BITACORA.ALUMNOS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: 'activo' },
        datos_nuevos: { estado: 'inactivo' },
      });
    });
  }
}
