import { PagoInscripcionServiceInterface } from '../../../../interfaces/pagoInscripcion.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
import { capitalizarTexto } from '../../../../../common/utils/capitalizarTexto';
import { ErrorNoEncontrado } from '../../../../../common/errores/errorNoEncontrado';
import { ErrorConflicto } from '../../../../../common/errores/errorConflicto';
import { sanearParaNombreArchivo } from '../../../../../common/utils/reportePdfBase';
import { construirComprobantePdf } from '../../../../../common/utils/comprobantePdfBase';

export class ComprobanteInscripcionReporte {
  constructor(private pagoInscripcionService: PagoInscripcionServiceInterface) {}

  async generarComprobante(
    idPago: number,
    fechaGeneracion: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const pago = await this.pagoInscripcionService.obtenerPagoConDetalle(idPago);
    if (!pago) throw new ErrorNoEncontrado('Pago no encontrado');
    if (pago.estado !== 'activo') {
      throw new ErrorConflicto('No se puede generar el comprobante de un pago anulado.');
    }

    const doc = construirComprobantePdf({
      titulo: 'COMPROBANTE DE PAGO DE INSCRIPCIÓN',
      cabecera: [
        [{ etiqueta: 'Encargado', valor: pago.encargado ?? '' }],
        [
          { etiqueta: 'No. de comprobante', valor: pago.numero_comprobante },
          { etiqueta: 'Fecha', valor: formatearFecha(pago.fecha) },
          { etiqueta: 'Ciclo escolar', valor: String(pago.ciclo_anio ?? '') },
        ],
      ],
      columnas: [
        { titulo: 'Alumno', ancho: 112 },
        { titulo: 'Grado', ancho: 90 },
        { titulo: 'Monto base', ancho: 62, alinear: 'right' },
        { titulo: 'Pronto pago', ancho: 62, alinear: 'right' },
        { titulo: 'Desc. adic.', ancho: 62, alinear: 'right' },
        { titulo: 'Subtotal', ancho: 64, alinear: 'right' },
      ],
      filas: pago.detalle.map((linea) => [
        linea.alumno ?? '',
        linea.grado ? capitalizarTexto(linea.grado) : '',
        `Q${formatearMoneda(linea.monto_base ?? 0)}`,
        `-Q${formatearMoneda(linea.desc_pronto_pago ?? 0)}`,
        `-Q${formatearMoneda(linea.descuento_adicional ?? 0)}`,
        `Q${formatearMoneda(linea.subtotal ?? 0)}`,
      ]),
      total: `Q${formatearMoneda(pago.total ?? 0)}`,
      fechaGeneracion,
    });

    const nombreArchivo = `comprobante-inscripcion-${sanearParaNombreArchivo(pago.numero_comprobante)}.pdf`;
    return { doc, nombreArchivo };
  }
}
