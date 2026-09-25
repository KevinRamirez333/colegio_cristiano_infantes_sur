import { RecepcionDocumentoServiceInterface } from './interfaces/recepcionDocumento.service.interface';
import { RecepcionDocumentoFiltros, RecepcionDocumentoRepository } from './repositories/recepcionDocumento.repository';
import { RecepcionDocumento } from './repositories/domain/recepcionDocumento';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import {
  DatosReporteDocumentacionAlumnos,
  ResumenDocumentacionReporte,
} from './interfaces/reportes/reportesAcademicos/reportesRecepcionDocumentos/documentacionAlumnos/datosReporteDocumentacionAlumnos';

export class RecepcionDocumentoService implements RecepcionDocumentoServiceInterface {
  constructor(
    private recepcionDocumentoRepository: RecepcionDocumentoRepository,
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

  async crearRecepcion(recepcion: RecepcionDocumento): Promise<number> {
    if (!recepcion.id_alumno || !recepcion.id_tipo_documento || !recepcion.id_ciclo) {
      throw new Error('Faltan datos para crear la recepción de documento');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorAlumnoTipoDocumentoCiclo(
      recepcion.id_alumno,
      recepcion.id_tipo_documento,
      recepcion.id_ciclo,
    );
    if (recepcionExistente) {
      throw new Error('Ya existe un registro de recepción para este alumno, documento y ciclo. Edítalo en vez de crear uno nuevo.');
    }
    return await this.recepcionDocumentoRepository.crearRecepcion(recepcion);
  }
  // Si no viene id_ciclo explícito (la pantalla principal no lo manda), se acota al
  // ciclo activo en vez de traer recepciones de todos los ciclos.
  async obtenerRecepciones(filtros?: RecepcionDocumentoFiltros): Promise<RecepcionDocumento[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.recepcionDocumentoRepository.obtenerRecepciones({
      ...filtros,
      id_ciclo: filtros?.id_ciclo ?? (cicloActivo.id_ciclo as number),
    });
  }
  async obtenerRecepcionPorId(id: number): Promise<RecepcionDocumento | null> {
    if (!id) {
      throw new Error('El id de la recepción es requerido');
    }
    return await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
  }
  async editarRecepcion(id: number, recepcion: RecepcionDocumento): Promise<void> {
    if (!id || !recepcion.estado) {
      throw new Error('Faltan datos para editar la recepción de documento');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new Error('Recepción no encontrada');
    }
    await this.recepcionDocumentoRepository.editarRecepcion(id, recepcion);
  }
  async anularRecepcion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la recepción es requerido');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new Error('Recepción no encontrada');
    }
    await this.recepcionDocumentoRepository.anularRecepcion(id);
  }
  async activarRecepcion(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id de la recepción es requerido');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new Error('Recepción no encontrada');
    }
    const otraVigente = await this.recepcionDocumentoRepository.obtenerRecepcionPorAlumnoTipoDocumentoCiclo(
      recepcionExistente.id_alumno,
      recepcionExistente.id_tipo_documento,
      recepcionExistente.id_ciclo,
    );
    if (otraVigente && otraVigente.id_recepcion !== id) {
      throw new Error('Ya existe una recepción activa para este alumno, documento y ciclo. No se puede reactivar esta.');
    }
    await this.recepcionDocumentoRepository.activarRecepcion(id);
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteDocumentacionAlumnos> {
    if (!fechaInicio || !fechaFin) {
      throw new Error('Debes indicar el rango de fechas');
    }
    if (fechaInicio > fechaFin) {
      throw new Error('La fecha desde no puede ser mayor a la fecha hasta');
    }
    if (!idCiclo) {
      throw new Error('El ciclo escolar es requerido');
    }
    const ciclo = await this.cicloEscolarRepository.obtenerCicloPorId(idCiclo);
    if (!ciclo) {
      throw new Error('Ciclo escolar no encontrado');
    }

    const filas = await this.recepcionDocumentoRepository.obtenerRecepcionesParaReporte(
      fechaInicio,
      fechaFin,
      idCiclo,
    );

    const resumen: ResumenDocumentacionReporte = {
      totalRegistros: filas.length,
      recibidos: filas.filter((fila) => fila.estado === 'recibido').length,
      pendientes: filas.filter((fila) => fila.estado === 'pendiente').length,
      incompletos: filas.filter((fila) => fila.estado === 'incompleto').length,
    };

    return {
      anioCiclo: ciclo.anio as number,
      resumen,
      filas: filas.map((fila) => ({
        alumno: fila.alumno,
        documento: fila.documento,
        fechaRecepcion: fila.fecha_recepcion,
        estado: fila.estado,
      })),
    };
  }
}
