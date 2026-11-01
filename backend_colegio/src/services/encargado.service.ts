import { EncargadoServiceInterface } from './interfaces/encargado.service.interface';
import { EncargadoRepository, EncargadoSelector } from './repositories/encargado.repository';
import { Encargado } from './repositories/domain/encargado';
import { AlumnoDeEncargado } from './repositories/domain/alumnoDeEncargado';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { GradoRepository } from './repositories/grado.repository';
import { GradoSeccionRepository } from './repositories/gradoSeccion.repository';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import {
  DatosReporteEncargadosGrado,
  EncargadoConAlumnosReporte,
  TablaSeccionEncargadosReporte,
} from './interfaces/reportes/reportesAdministrativos/reportesEncargados/encargadosGrado/datosReporteEncargadosGrado';

export class EncargadoService implements EncargadoServiceInterface {
  constructor(
    private encargadoRepository: EncargadoRepository,
    private gradoRepository: GradoRepository,
    private gradoSeccionRepository: GradoSeccionRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
  ) {}

  private async obtenerCicloActivo() {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return cicloActivo;
  }

  async crearEncargado(encargado: Encargado, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!encargado.nombre || !encargado.apellido) {
      throw new Error('El nombre y el apellido del encargado son requeridos');
    }
    this.validarDpi(encargado.dpi);
    this.validarTelefono(encargado.telefono);
    try {
      return await this.encargadoRepository.crearEncargado(encargado, infoAutor);
    } catch (error: any) {
      this.traducirErrorDpiDuplicado(error);
      throw error;
    }
  }

  // El teléfono es obligatorio: se necesita para contactar al encargado ante cualquier eventualidad.
  private validarTelefono(telefono: string | null | undefined) {
    if (!telefono) {
      throw new Error('El teléfono del encargado es requerido');
    }
    if (!/^\d{8}$/.test(telefono)) {
      throw new Error('El teléfono debe tener 8 dígitos numéricos.');
    }
  }

  private validarDpi(dpi: string | undefined) {
    if (!dpi) {
      throw new Error('El DPI del encargado es requerido');
    }
    if (!/^\d{13}$/.test(dpi)) {
      throw new Error('El DPI debe tener 13 dígitos.');
    }
  }

  private traducirErrorDpiDuplicado(error: any) {
    if (error.code === 'ER_DUP_ENTRY' && error.sqlMessage?.includes('dpi')) {
      throw new ErrorConflicto('Ya existe un encargado registrado con ese DPI.');
    }
  }
  async obtenerEncargados(): Promise<Encargado[]> {
    return await this.encargadoRepository.obtenerEncargados();
  }
  async obtenerEncargadosSelector(): Promise<EncargadoSelector[]> {
    return await this.encargadoRepository.obtenerEncargadosSelector();
  }
  async obtenerEncargadoPorId(id: number): Promise<Encargado | null> {
    if (!id) {
      throw new Error('El id del encargado es requerido');
    }
    return await this.encargadoRepository.obtenerEncargadoPorId(id);
  }
  async actualizarEncargado(id: number, encargado: Encargado, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !encargado.nombre || !encargado.apellido) {
      throw new Error('Faltan datos para actualizar el encargado');
    }
    this.validarDpi(encargado.dpi);
    this.validarTelefono(encargado.telefono);
    const encargadoExistente = await this.encargadoRepository.obtenerEncargadoPorId(id);
    if (!encargadoExistente) {
      throw new ErrorNoEncontrado('Encargado no encontrado');
    }
    try {
      await this.encargadoRepository.actualizarEncargado(id, encargado, infoAutor);
    } catch (error: any) {
      this.traducirErrorDpiDuplicado(error);
      throw error;
    }
  }
  async activarEncargado(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del encargado es requerido');
    }
    const encargadoExistente = await this.encargadoRepository.obtenerEncargadoPorId(id);
    if (!encargadoExistente) {
      throw new ErrorNoEncontrado('Encargado no encontrado');
    }
    await this.encargadoRepository.activarEncargado(id, infoAutor);
  }
  async desactivarEncargado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del encargado es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar al encargado');
    const encargadoExistente = await this.encargadoRepository.obtenerEncargadoPorId(id);
    if (!encargadoExistente) {
      throw new ErrorNoEncontrado('Encargado no encontrado');
    }
    await this.encargadoRepository.desactivarEncargado(id, infoAutor, motivoLimpio);
  }
  async obtenerAlumnosDeEncargado(idEncargado: number): Promise<AlumnoDeEncargado[]> {
    if (!idEncargado) {
      throw new Error('El id del encargado es requerido');
    }
    const encargadoExistente = await this.encargadoRepository.obtenerEncargadoPorId(idEncargado);
    if (!encargadoExistente) {
      throw new ErrorNoEncontrado('Encargado no encontrado');
    }
    return await this.encargadoRepository.obtenerAlumnosDeEncargado(idEncargado);
  }

  async generarDatosReporteEncargadosGrado(
    idGrado: number,
    idGradoSeccion: number | null,
  ): Promise<DatosReporteEncargadosGrado> {
    if (!idGrado) {
      throw new Error('El grado es requerido');
    }
    const grado = await this.gradoRepository.obtenerGradoPorId(idGrado);
    if (!grado) {
      throw new ErrorNoEncontrado('Grado no encontrado');
    }

    const cicloActivo = await this.obtenerCicloActivo();

    let nombreSeccionPedida: string | null = null;
    if (idGradoSeccion !== null) {
      const gradoSeccion = await this.gradoSeccionRepository.obtenerPorId(idGradoSeccion);
      if (!gradoSeccion) {
        throw new ErrorNoEncontrado('Sección no encontrada');
      }
      if (gradoSeccion.id_grado !== idGrado) {
        throw new Error('La sección no pertenece al grado seleccionado');
      }
      if (gradoSeccion.id_ciclo !== cicloActivo.id_ciclo) {
        throw new Error('La sección no pertenece al ciclo activo');
      }
      nombreSeccionPedida = gradoSeccion.seccion ?? null;
    }

    const filas = await this.encargadoRepository.obtenerEncargadosPorGradoYCiclo(
      idGrado,
      cicloActivo.id_ciclo as number,
      idGradoSeccion,
    );

    const porSeccion = new Map<string, { encargados: Map<number, EncargadoConAlumnosReporte>; sinEncargado: string[] }>();
    for (const fila of filas) {
      if (!porSeccion.has(fila.seccion)) {
        porSeccion.set(fila.seccion, { encargados: new Map(), sinEncargado: [] });
      }
      const acumulador = porSeccion.get(fila.seccion)!;
      const nombreAlumno = `${fila.alumno_nombre} ${fila.alumno_apellido}`;

      if (fila.id_encargado === null) {
        acumulador.sinEncargado.push(nombreAlumno);
        continue;
      }

      if (!acumulador.encargados.has(fila.id_encargado)) {
        acumulador.encargados.set(fila.id_encargado, {
          nombreCompleto: `${fila.encargado_nombre} ${fila.encargado_apellido}`,
          telefono: fila.telefono,
          direccion: fila.direccion,
          alumnos: [],
        });
      }
      acumulador.encargados.get(fila.id_encargado)!.alumnos.push(nombreAlumno);
    }

    // Se pidió una sección puntual: aunque no tenga alumnos, igual se muestra su tabla
    // (vacía) en vez de desaparecer del reporte.
    if (nombreSeccionPedida !== null && !porSeccion.has(nombreSeccionPedida)) {
      porSeccion.set(nombreSeccionPedida, { encargados: new Map(), sinEncargado: [] });
    }

    const tablas: TablaSeccionEncargadosReporte[] = Array.from(porSeccion.entries())
      .sort(([seccionA], [seccionB]) => seccionA.localeCompare(seccionB))
      .map(([seccion, acumulador]) => ({
        seccion,
        encargados: Array.from(acumulador.encargados.values()).sort((a, b) =>
          a.nombreCompleto.localeCompare(b.nombreCompleto),
        ),
        alumnosSinEncargado: acumulador.sinEncargado.sort((a, b) => a.localeCompare(b)),
      }));

    return {
      grado: grado.nombre as string,
      anioCiclo: cicloActivo.anio as number,
      todasLasSecciones: idGradoSeccion === null,
      tablas,
    };
  }
}
