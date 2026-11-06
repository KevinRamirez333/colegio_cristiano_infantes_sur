import { PagoUniformeServiceInterface } from '../../../../interfaces/pagoUniforme.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
import { capitalizarTexto } from '../../../../../common/utils/capitalizarTexto';
import { ErrorNoEncontrado } from '../../../../../common/errores/errorNoEncontrado';
import { ErrorConflicto } from '../../../../../common/errores/errorConflicto';
import { sanearParaNombreArchivo } from '../../../../../common/utils/reportePdfBase';
import { construirComprobantePdf } from '../../../../../common/utils/comprobantePdfBase';

export class ComprobanteUniformeReporte {
  constructor(private pagoUniformeService: PagoUniformeServiceInterface) {}

  async generarComprobante(
    idPago: number,
    fechaGeneracion: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const pago = await this.pagoUniformeService.obtenerPagoConDetalle(idPago);
    if (!pago) throw new ErrorNoEncontrado('Pago no encontrado');
    if (pago.estado !== 'activo') {
      throw new ErrorConflicto('No se puede generar el comprobante de un pago anulado.');
    }

    const doc = construirComprobantePdf({
      titulo: 'COMPROBANTE DE PAGO DE UNIFORMES',
      cabecera: [
        [{ etiqueta: 'Encargado', valor: pago.encargado ?? '' }],
        [
          { etiqueta: 'No. de comprobante', valor: String(pago.id_pago) },
          { etiqueta: 'Fecha', valor: formatearFecha(pago.fecha) },
          { etiqueta: 'Ciclo escolar', valor: String(pago.ciclo_anio ?? '') },
        ],
      ],
      columnas: [
        { titulo: 'Alumno', ancho: 112 },
        { titulo: 'Uniforme', ancho: 100 },
        { titulo: 'Talla', ancho: 50 },
        { titulo: 'Cantidad', ancho: 50, alinear: 'right' },
        { titulo: 'Precio unitario', ancho: 70, alinear: 'right' },
        { titulo: 'Subtotal', ancho: 70, alinear: 'right' },
      ],
      filas: pago.detalle.map((linea) => [
        linea.alumno ?? '',
        linea.uniforme ? capitalizarTexto(linea.uniforme) : '',
        linea.talla ?? '',
        String(linea.cantidad ?? 0),
        `Q${formatearMoneda(linea.precio_unitario ?? 0)}`,
        `Q${formatearMoneda(linea.subtotal ?? 0)}`,
      ]),
      total: `Q${formatearMoneda(pago.total ?? 0)}`,
      fechaGeneracion,
    });

    const nombreArchivo = `comprobante-uniformes-${sanearParaNombreArchivo(String(pago.id_pago))}.pdf`;
    return { doc, nombreArchivo };
  }
}
