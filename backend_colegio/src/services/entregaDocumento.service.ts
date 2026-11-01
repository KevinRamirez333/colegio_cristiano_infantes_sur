import { EntregaDocumentoServiceInterface } from './interfaces/entregaDocumento.service.interface';
import { EntregaDocumentoFiltros, EntregaDocumentoRepository } from './repositories/entregaDocumento.repository';
import { EntregaDocumento } from './repositories/domain/entregaDocumento';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { HistorialAnulacion } from './repositories/domain/historialAnulacion';
import { validarMotivo } from '../common/utils/validarMotivo';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { EncargadoRepository } from './repositories/encargado.repository';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import {
  DatosReporteEntregaAlumnos,
  ResumenEntregaReporte,
} from './interfaces/reportes/reportesAcademicos/reportesEntregaDocumentos/entregaAlumnos/datosReporteEntregaAlumnos';

export class EntregaDocumentoService implements EntregaDocumentoServiceInterface {
  constructor(
    private entregaDocumentoRepository: EntregaDocumentoRepository,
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

  async crearEntrega(entrega: EntregaDocumento, infoAutor: InfoAutorBitacora): Promise<number> {
    if (
      !entrega.id_alumno ||
      !entrega.id_tipo_documento ||
      !entrega.id_ciclo ||
      !entrega.id_empleado ||
      !entrega.id_encargado
    ) {
      throw new Error('Faltan datos para crear la entrega de documento');
    }
    if (!(await this.encargadoRepository.existeVinculoActivo(entrega.id_alumno, entrega.id_encargado))) {
      throw new Error('El encargado no está vinculado activamente a este alumno');
    }
    const entregaExistente = await this.entregaDocumentoRepository.obtenerEntregaPorAlumnoTipoDocumentoCiclo(
      entrega.id_alumno,
      entrega.id_tipo_documento,
      entrega.id_ciclo,
    );
    if (entregaExistente) {
      throw new ErrorConflicto('Ya existe un registro de entrega para este alumno, documento y ciclo. Edítalo en vez de crear uno nuevo.');
    }
    // Por defecto la entrega se registra como entregada (lo normal es registrarla cuando el
    // documento ya se entregó).
    const estado = entrega.estado ?? 'entregado';
    if (!['pendiente', 'entregado', 'incompleto'].includes(estado)) {
      throw new Error('El estado de la entrega no es válido');
    }
    return await this.entregaDocumentoRepository.crearEntrega({ ...entrega, estado }, infoAutor);
  }
  // Si no viene id_ciclo explícito (la pantalla principal no lo manda), se acota al
  // ciclo activo en vez de traer entregas de todos los ciclos.
  async obtenerEntregas(filtros?: EntregaDocumentoFiltros): Promise<EntregaDocumento[]> {
    const cicloActivo = await this.obtenerCicloActivo();
    return await this.entregaDocumentoRepository.obtenerEntregas({
      ...filtros,
      id_ciclo: filtros?.id_ciclo ?? (cicloActivo.id_ciclo as number),
    });
  }
  async obtenerEntregaPorId(id: number): Promise<EntregaDocumento | null> {
    if (!id) {
      throw new Error('El id de la entrega es requerido');
    }
    return await this.entregaDocumentoRepository.obtenerEntregaPorId(id);
  }
  async editarEntrega(id: number, entrega: EntregaDocumento, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id || !entrega.estado) {
      throw new Error('Faltan datos para editar la entrega de documento');
    }
    const entregaExistente = await this.entregaDocumentoRepository.obtenerEntregaPorId(id);
    if (!entregaExistente) {
      throw new ErrorNoEncontrado('Entrega no encontrada');
    }
    if (entregaExistente.estadoRegistro === 'inactivo') {
      throw new ErrorConflicto('No se puede editar una entrega anulada');
    }
    await this.entregaDocumentoRepository.editarEntrega(id, entrega, infoAutor);
  }
  async anularEntrega(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id de la entrega es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para anular la entrega');
    const entregaExistente = await this.entregaDocumentoRepository.obtenerEntregaPorId(id);
    if (!entregaExistente) {
      throw new ErrorNoEncontrado('Entrega no encontrada');
    }
    if (entregaExistente.estadoRegistro === 'inactivo') {
      throw new ErrorConflicto('La entrega ya está anulada');
    }
    await this.entregaDocumentoRepository.anularEntrega(id, infoAutor, motivoLimpio);
  }
  async obtenerHistorialAnulacion(id: number): Promise<HistorialAnulacion[]> {
    if (!id) {
      throw new Error('El id de la entrega es requerido');
    }
    const entregaExistente = await this.entregaDocumentoRepository.obtenerEntregaPorId(id);
    if (!entregaExistente) {
      throw new ErrorNoEncontrado('Entrega no encontrada');
    }
    return await this.entregaDocumentoRepository.obtenerHistorialAnulacion(id);
  }

  async generarDatosReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<DatosReporteEntregaAlumnos> {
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

    const filas = await this.entregaDocumentoRepository.obtenerEntregasParaReporte(fechaInicio, fechaFin, idCiclo);

    const resumen: ResumenEntregaReporte = {
      totalRegistros: filas.length,
      entregados: filas.filter((fila) => fila.estado === 'entregado').length,
      pendientes: filas.filter((fila) => fila.estado === 'pendiente').length,
      incompletos: filas.filter((fila) => fila.estado === 'incompleto').length,
    };

    return {
      anioCiclo: ciclo.anio as number,
      resumen,
      filas: filas.map((fila) => ({
        entregadoPor: fila.entregado_por,
        alumno: fila.alumno,
        encargado: fila.encargado,
        documento: fila.documento,
        fechaEntrega: fila.fecha_entrega,
        estado: fila.estado,
      })),
    };
  }
}
