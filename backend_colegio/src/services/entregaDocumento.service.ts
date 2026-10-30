import { EntregaDocumentoServiceInterface } from './interfaces/entregaDocumento.service.interface';
import { EntregaDocumentoFiltros, EntregaDocumentoRepository } from './repositories/entregaDocumento.repository';
import { EntregaDocumento } from './repositories/domain/entregaDocumento';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { CicloEscolarRepository } from './repositories/cicloEscolar.repository';
import { EncargadoRepository } from './repositories/encargado.repository';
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
      throw new Error('Ya existe un registro de entrega para este alumno, documento y ciclo. Edítalo en vez de crear uno nuevo.');
    }
    return await this.entregaDocumentoRepository.crearEntrega(entrega, infoAutor);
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
      throw new Error('Entrega no encontrada');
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
      throw new Error('Entrega no encontrada');
    }
    await this.entregaDocumentoRepository.anularEntrega(id, infoAutor, motivoLimpio);
  }
  async activarEntrega(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id de la entrega es requerido');
    }
    const entregaExistente = await this.entregaDocumentoRepository.obtenerEntregaPorId(id);
    if (!entregaExistente) {
      throw new Error('Entrega no encontrada');
    }
    const otraVigente = await this.entregaDocumentoRepository.obtenerEntregaPorAlumnoTipoDocumentoCiclo(
      entregaExistente.id_alumno,
      entregaExistente.id_tipo_documento,
      entregaExistente.id_ciclo,
    );
    if (otraVigente && otraVigente.id_entrega !== id) {
      throw new Error('Ya existe una entrega activa para este alumno, documento y ciclo. No se puede reactivar esta.');
    }
    await this.entregaDocumentoRepository.activarEntrega(id, infoAutor);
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
      throw new Error('Ciclo escolar no encontrado');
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
