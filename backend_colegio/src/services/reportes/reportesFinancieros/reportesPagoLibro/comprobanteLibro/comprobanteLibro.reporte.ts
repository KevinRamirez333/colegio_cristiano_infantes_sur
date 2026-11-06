import { PagoLibroServiceInterface } from '../../../../interfaces/pagoLibro.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
import { capitalizarTexto } from '../../../../../common/utils/capitalizarTexto';
import { ErrorNoEncontrado } from '../../../../../common/errores/errorNoEncontrado';
import { ErrorConflicto } from '../../../../../common/errores/errorConflicto';
import { sanearParaNombreArchivo } from '../../../../../common/utils/reportePdfBase';
import { construirComprobantePdf } from '../../../../../common/utils/comprobantePdfBase';

export class ComprobanteLibroReporte {
  constructor(private pagoLibroService: PagoLibroServiceInterface) {}

  async generarComprobante(
    idPago: number,
    fechaGeneracion: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const pago = await this.pagoLibroService.obtenerPagoConDetalle(idPago);
    if (!pago) throw new ErrorNoEncontrado('Pago no encontrado');
    if (pago.estado !== 'activo') {
      throw new ErrorConflicto('No se puede generar el comprobante de un pago anulado.');
    }

    const doc = construirComprobantePdf({
      titulo: 'COMPROBANTE DE PAGO DE LIBROS',
      cabecera: [
        [{ etiqueta: 'Encargado', valor: pago.encargado ?? '' }],
        [
          { etiqueta: 'No. de comprobante', valor: String(pago.id_pago_libro) },
          { etiqueta: 'Fecha', valor: formatearFecha(pago.fecha) },
          { etiqueta: 'Ciclo escolar', valor: String(pago.ciclo_anio ?? '') },
        ],
      ],
      columnas: [
        { titulo: 'Alumno', ancho: 150 },
        { titulo: 'Tipo', ancho: 70 },
        { titulo: 'Ítem', ancho: 150 },
        { titulo: 'Precio', ancho: 82, alinear: 'right' },
      ],
      filas: pago.detalle.map((linea) => [
        linea.alumno ?? '',
        linea.tipo === 'paquete' ? 'Paquete' : 'Libro',
        linea.nombre ? capitalizarTexto(linea.nombre) : '',
        `Q${formatearMoneda(linea.subtotal ?? 0)}`,
      ]),
      total: `Q${formatearMoneda(pago.total ?? 0)}`,
      fechaGeneracion,
    });

    const nombreArchivo = `comprobante-libros-${sanearParaNombreArchivo(String(pago.id_pago_libro))}.pdf`;
    return { doc, nombreArchivo };
  }
}
