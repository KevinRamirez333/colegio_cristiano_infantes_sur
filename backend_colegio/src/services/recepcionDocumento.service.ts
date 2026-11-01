import { RecepcionDocumentoServiceInterface } from './interfaces/recepcionDocumento.service.interface';
import { RecepcionDocumentoFiltros, RecepcionDocumentoRepository } from './repositories/recepcionDocumento.repository';
import { RecepcionDocumento } from './repositories/domain/recepcionDocumento';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { EncargadoRepository } from './repositories/encargado.repository';
import { fechaHoy } from '../common/utils/fechaHoy';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import {
  DatosReporteDocumentacionAlumnos,
  ResumenDocumentacionReporte,
} from './interfaces/reportes/reportesAcademicos/reportesRecepcionDocumentos/documentacionAlumnos/datosReporteDocumentacionAlumnos';

export class RecepcionDocumentoService implements RecepcionDocumentoServiceInterface {
  constructor(
    private recepcionDocumentoRepository: RecepcionDocumentoRepository,
    private cicloEscolarRepository: CicloEscolarRepository,
    private encargadoRepository: EncargadoRepository,
  ) {}

  private async obtenerCicloActivo() {
    const ciclos = await this.cicloEscolarRepository.obtenerCiclos();
    const cicloActivo = ciclos.find((ciclo) => ciclo.estado === 'activo');
    if (!cicloActivo) {
      throw new Error('No hay un ciclo escolar activo');
    }
    return cicloActivo;
  }

  // La fecha de recepción es la del día en que llegó el documento: debe tener formato
  // YYYY-MM-DD y no puede ser futura.
  private validarFechaRecepcion(fecha: string | null | undefined): string {
    if (!fecha) {
      throw new Error('La fecha de recepción es requerida');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || isNaN(Date.parse(fecha))) {
      throw new Error('La fecha de recepción no es válida');
    }
    if (fecha > fechaHoy()) {
      throw new Error('La fecha de recepción no puede ser futura');
    }
    return fecha;
  }

  async crearRecepcion(recepcion: RecepcionDocumento, infoAutor: InfoAutorBitacora): Promise<number> {
    if (!recepcion.id_alumno || !recepcion.id_tipo_documento || !recepcion.id_ciclo || !recepcion.id_encargado) {
      throw new Error('Faltan datos para crear la recepción de documento');
    }
    // Un documento se registra cuando llega, así que nace como recibido o incompleto;
    // 'pendiente' solo existe al editar un registro (por ejemplo, si se devolvió).
    const estado = recepcion.estado ?? 'recibido';
    if (estado !== 'recibido' && estado !== 'incompleto') {
      throw new Error('Al registrar una recepción el estado debe ser recibido o incompleto');
    }
    const fechaRecepcion = this.validarFechaRecepcion(recepcion.fecha_recepcion);
    if (!(await this.encargadoRepository.existeVinculoActivo(recepcion.id_alumno, recepcion.id_encargado))) {
      throw new Error('El encargado no está vinculado activamente a este alumno');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorAlumnoTipoDocumentoCiclo(
      recepcion.id_alumno,
      recepcion.id_tipo_documento,
      recepcion.id_ciclo,
    );
    if (recepcionExistente) {
      throw new ErrorConflicto('Ya existe un registro de recepción para este alumno, documento y ciclo. Edítalo en vez de crear uno nuevo.');
    }
    return await this.recepcionDocumentoRepository.crearRecepcion(
      {
        ...recepcion,
        estado,
        fecha_recepcion: fechaRecepcion,
      },
      infoAutor,
    );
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
  async editarRecepcion(id: number, recepcion: RecepcionDocumento, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !recepcion.estado) {
      throw new Error('Faltan datos para editar la recepción de documento');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new ErrorNoEncontrado('Recepción no encontrada');
    }
    if (recepcionExistente.estadoRegistro === 'inactivo') {
      throw new ErrorConflicto('No se puede editar una recepción anulada');
    }
    if (!['pendiente', 'recibido', 'incompleto'].includes(recepcion.estado)) {
      throw new Error('El estado de la recepción no es válido');
    }
    // Pendiente significa que el documento no está en la escuela, así que no tiene fecha
    // de recepción; recibido e incompleto sí la exigen.
    const fechaRecepcion =
      recepcion.estado === 'pendiente' ? null : this.validarFechaRecepcion(recepcion.fecha_recepcion);
    await this.recepcionDocumentoRepository.editarRecepcion(
      id,
      { ...recepcion, fecha_recepcion: fechaRecepcion },
      infoAutor,
    );
  }
  async anularRecepcion(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la recepción es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para anular la recepción');
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new ErrorNoEncontrado('Recepción no encontrada');
    }
    if (recepcionExistente.estadoRegistro === 'inactivo') {
      throw new ErrorConflicto('La recepción ya está anulada');
    }
    await this.recepcionDocumentoRepository.anularRecepcion(id, infoAutor, motivoLimpio);
  }
  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id de la recepción es requerido');
    }
    const recepcionExistente = await this.recepcionDocumentoRepository.obtenerRecepcionPorId(id);
    if (!recepcionExistente) {
      throw new ErrorNoEncontrado('Recepción no encontrada');
    }
    return await this.recepcionDocumentoRepository.obtenerHistorialAnulacion(id);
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
      throw new ErrorNoEncontrado('Ciclo escolar no encontrado');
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
