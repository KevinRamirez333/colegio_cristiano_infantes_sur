import type { PoolConnection } from 'mysql2/promise';
import { FilaMateriaGradoReporte, MateriaRepository, MateriaSelector } from '../../materia.repository';
import { Materia } from '../../domain/materia';
import { GradoDeMateria } from '../../domain/gradoDeMateria';
import { InfoAutorBitacora, PROCESOS_BITACORA, TABLAS_BITACORA } from '../../domain/bitacora';
import connector from '../../../../common/persistence/persistence.mysql';
import { ejecutarEnTransaccion } from '../../../../common/persistence/ejecutarEnTransaccion';
import { registrarBitacoraEnTransaccion } from '../../../../common/persistence/bitacora/registrarBitacora.mysql';
import { calcularCambios } from '../../../../common/utils/bitacora/calcularCambios';
import { ErrorNoEncontrado } from '../../../../common/errores/errorNoEncontrado';

interface MateriaParaBitacora {
  nombre: string;
  estado: number;
}

// Lee los datos de la materia necesarios para armar la bitácora y bloquea su fila hasta que
// termine la transacción.
async function leerMateriaParaBitacora(conexion: PoolConnection, id: number): Promise<MateriaParaBitacora> {
  const [filas]: any = await conexion.query('select nombre, estado from materias where id_materia = ? for update', [
    id,
  ]);
  if (filas.length === 0) {
    throw new ErrorNoEncontrado('Materia no encontrada');
  }
  return filas[0] as MateriaParaBitacora;
}

function describirMateria(nombre: string): string {
  return `Materia ${nombre}`;
}

export class MateriaRepositoryMySQL implements MateriaRepository {
  async crearMateria(materia: Materia, infoAutor: InfoAutorBitacora): Promise<number> {
    return await ejecutarEnTransaccion(async (conexion) => {
      const [result]: any = await conexion.query('insert into materias (nombre) values (?)', [materia.nombre]);
      const id = result.insertId as number;
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.MATERIAS,
        registro_id: id,
        descripcion_resumen: describirMateria(materia.nombre),
        proceso: PROCESOS_BITACORA.MATERIAS,
        accion: 'INSERT',
        datos_nuevos: { nombre: materia.nombre },
      });
      return id;
    });
  }
  async obtenerMaterias(): Promise<Materia[]> {
    const query = `SELECT id_materia, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materias`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerMateriasSelector(): Promise<MateriaSelector[]> {
    const query = `SELECT id_materia, nombre
      FROM materias
      WHERE estado = 1
      ORDER BY nombre`;
    const [rows]: any = await connector.query(query);
    return rows;
  }
  async obtenerMateriaPorId(id: number): Promise<Materia | null> {
    const query = `SELECT id_materia, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materias WHERE id_materia = ?`;
    const [rows]: any = await connector.query(query, [id]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Materia;
  }
  async obtenerMateriaPorNombre(nombre: string): Promise<Materia | null> {
    const query = `SELECT id_materia, nombre,
      CASE WHEN estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materias WHERE nombre = ?`;
    const [rows]: any = await connector.query(query, [nombre]);
    if (rows.length === 0) {
      return null;
    }
    return rows[0] as Materia;
  }
  async actualizarMateria(id: number, materia: Materia, infoAutor: InfoAutorBitacora): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const actual = await leerMateriaParaBitacora(conexion, id);
      const { datosAnteriores, datosNuevos, huboCambios } = calcularCambios(
        { nombre: actual.nombre },
        { nombre: materia.nombre },
      );
      // Si no cambió nada no hay nada que guardar ni que registrar.
      if (!huboCambios) {
        return;
      }
      await conexion.query('update materias set nombre = ? where id_materia = ?', [materia.nombre, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.MATERIAS,
        registro_id: id,
        descripcion_resumen: describirMateria(actual.nombre),
        proceso: PROCESOS_BITACORA.MATERIAS,
        accion: 'UPDATE',
        datos_anteriores: datosAnteriores,
        datos_nuevos: datosNuevos,
      });
    });
  }
  async activarMateria(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    await this.cambiarEstado(id, true, infoAutor, null);
  }
  async desactivarMateria(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    await this.cambiarEstado(id, false, infoAutor, motivo);
  }
  private async cambiarEstado(
    id: number,
    activo: boolean,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void> {
    await ejecutarEnTransaccion(async (conexion) => {
      const materia = await leerMateriaParaBitacora(conexion, id);
      // Si ya está en ese estado no hay nada que cambiar ni que registrar.
      if (Boolean(materia.estado) === activo) {
        return;
      }
      await conexion.query('update materias set estado = ? where id_materia = ?', [activo ? 1 : 0, id]);
      await registrarBitacoraEnTransaccion(conexion, {
        ...infoAutor,
        tabla_afectada: TABLAS_BITACORA.MATERIAS,
        registro_id: id,
        descripcion_resumen: describirMateria(materia.nombre),
        proceso: PROCESOS_BITACORA.MATERIAS,
        accion: 'UPDATE',
        motivo,
        datos_anteriores: { estado: activo ? 'inactivo' : 'activo' },
        datos_nuevos: { estado: activo ? 'activo' : 'inactivo' },
      });
    });
  }
  async obtenerGradosDeMateria(idMateria: number): Promise<GradoDeMateria[]> {
    const query = `SELECT g.id_grado, g.nombre,
      CASE WHEN mg.estado = 1 THEN 'activo' ELSE 'inactivo' END AS estado
      FROM materia_grado mg
      INNER JOIN grados g ON mg.id_grado = g.id_grado
      WHERE mg.id_materia = ? AND mg.estado = 1 AND g.estado = 1`;
    const [rows]: any = await connector.query(query, [idMateria]);
    return rows;
  }
  async obtenerMateriasParaReporte(idGrado: number | null): Promise<FilaMateriaGradoReporte[]> {
    let query = `SELECT g.id_grado, g.nombre AS grado, n.nombre AS nivel, m.nombre AS materia
      FROM materia_grado mg
      INNER JOIN materias m ON m.id_materia = mg.id_materia
      INNER JOIN grados g ON g.id_grado = mg.id_grado
      INNER JOIN nivel_educativo n ON n.id_nivel = g.id_nivel
      WHERE mg.estado = 1 AND m.estado = 1 AND g.estado = 1`;
    const params: any[] = [];
    if (idGrado) {
      query += ' AND g.id_grado = ?';
      params.push(idGrado);
    }
    query += ' ORDER BY g.nombre, m.nombre';
    const [rows]: any = await connector.query(query, params);
    return rows;
  }
}
