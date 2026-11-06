import { PagoActividadServiceInterface } from '../../../../interfaces/pagoActividad.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
import { capitalizarTexto } from '../../../../../common/utils/capitalizarTexto';
import { ErrorNoEncontrado } from '../../../../../common/errores/errorNoEncontrado';
import { ErrorConflicto } from '../../../../../common/errores/errorConflicto';
import { sanearParaNombreArchivo } from '../../../../../common/utils/reportePdfBase';
import { construirComprobantePdf } from '../../../../../common/utils/comprobantePdfBase';

export class ComprobanteActividadReporte {
  constructor(private pagoActividadService: PagoActividadServiceInterface) {}

  async generarComprobante(
    idPago: number,
    fechaGeneracion: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const pago = await this.pagoActividadService.obtenerPagoConDetalle(idPago);
    if (!pago) throw new ErrorNoEncontrado('Pago no encontrado');
    if (pago.estado !== 'activo') {
      throw new ErrorConflicto('No se puede generar el comprobante de un pago anulado.');
    }

    const doc = construirComprobantePdf({
      titulo: 'COMPROBANTE DE PAGO DE ACTIVIDADES',
      cabecera: [
        [{ etiqueta: 'Encargado', valor: pago.encargado ?? '' }],
        [
          { etiqueta: 'No. de comprobante', valor: String(pago.id_pago) },
          { etiqueta: 'Fecha', valor: formatearFecha(pago.fecha) },
          { etiqueta: 'Ciclo escolar', valor: String(pago.ciclo_anio ?? '') },
        ],
      ],
      columnas: [
        { titulo: 'Alumno', ancho: 160 },
        { titulo: 'Actividad', ancho: 160 },
        { titulo: 'Precio unitario', ancho: 66, alinear: 'right' },
        { titulo: 'Subtotal', ancho: 66, alinear: 'right' },
      ],
      filas: pago.detalle.map((linea) => [
        linea.alumno ?? '',
        linea.actividad ? capitalizarTexto(linea.actividad) : '',
        `Q${formatearMoneda(linea.precio_unitario ?? 0)}`,
        `Q${formatearMoneda(linea.subtotal ?? 0)}`,
      ]),
      total: `Q${formatearMoneda(pago.total ?? 0)}`,
      fechaGeneracion,
    });

    const nombreArchivo = `comprobante-actividades-${sanearParaNombreArchivo(String(pago.id_pago))}.pdf`;
    return { doc, nombreArchivo };
  }
}
