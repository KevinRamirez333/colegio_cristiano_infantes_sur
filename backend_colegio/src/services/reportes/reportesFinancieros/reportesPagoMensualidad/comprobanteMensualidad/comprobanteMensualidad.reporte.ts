import { PagoMensualidadServiceInterface } from '../../../../interfaces/pagoMensualidad.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
import { capitalizarTexto } from '../../../../../common/utils/capitalizarTexto';
import { NOMBRES_MESES } from '../../../../../common/utils/nombresMeses';
import { ErrorNoEncontrado } from '../../../../../common/errores/errorNoEncontrado';
import { ErrorConflicto } from '../../../../../common/errores/errorConflicto';
import { sanearParaNombreArchivo } from '../../../../../common/utils/reportePdfBase';
import { construirComprobantePdf } from '../../../../../common/utils/comprobantePdfBase';

export class ComprobanteMensualidadReporte {
  constructor(private pagoMensualidadService: PagoMensualidadServiceInterface) {}

  async generarComprobante(
    idPago: number,
    fechaGeneracion: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const pago = await this.pagoMensualidadService.obtenerPagoConDetalle(idPago);
    if (!pago) throw new ErrorNoEncontrado('Pago no encontrado');
    if (pago.estado !== 'activo') {
      throw new ErrorConflicto('No se puede generar el comprobante de un pago anulado.');
    }

    const doc = construirComprobantePdf({
      titulo: 'COMPROBANTE DE PAGO DE MENSUALIDAD',
      cabecera: [
        [{ etiqueta: 'Encargado', valor: pago.encargado ?? '' }],
        [
          { etiqueta: 'No. de comprobante', valor: pago.numero_comprobante },
          { etiqueta: 'Fecha', valor: formatearFecha(pago.fecha) },
          { etiqueta: 'Ciclo escolar', valor: String(pago.ciclo_anio ?? '') },
        ],
      ],
      columnas: [
        { titulo: 'Alumno', ancho: 130 },
        { titulo: 'Grado', ancho: 100 },
        { titulo: 'Sección', ancho: 60 },
        { titulo: 'Mes pagado', ancho: 90 },
        { titulo: 'Monto', ancho: 72, alinear: 'right' },
      ],
      filas: pago.detalle.map((linea) => [
        linea.alumno ?? '',
        linea.grado ? capitalizarTexto(linea.grado) : '',
        linea.seccion ? capitalizarTexto(linea.seccion) : '',
        `${NOMBRES_MESES[(linea.mes ?? 1) - 1]} ${linea.anio ?? ''}`,
        `Q${formatearMoneda(linea.monto_pagado ?? 0)}`,
      ]),
      total: `Q${formatearMoneda(pago.total ?? 0)}`,
      fechaGeneracion,
    });

    const nombreArchivo = `comprobante-mensualidad-${sanearParaNombreArchivo(pago.numero_comprobante)}.pdf`;
    return { doc, nombreArchivo };
  }
}
