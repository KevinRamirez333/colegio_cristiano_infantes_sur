import PDFDocument from 'pdfkit';
import fs from 'fs';
import { BalanceFinancieroServiceInterface } from '../../../interfaces/balanceFinanciero.service.interface';
import { GrupoBalance } from '../../../interfaces/reportes/reportesFinancieros/balanceFinanciero/datosReporteBalance';
import { formatearMoneda } from '../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../common/utils/formatearFecha';
import {
  ANCHO_CONTENIDO,
  COLOR_BORDE,
  COLOR_GRIS,
  COLOR_GRIS_CLARO,
  COLOR_TEXTO,
  DIRECCION_COLEGIO,
  FUENTE_ARIAL_NEGRITA,
  FUENTE_TIMES_NEGRITA,
  MARGEN_DER,
  MARGEN_IZQ,
  NOMBRE_COLEGIO_LINEA1,
  NOMBRE_COLEGIO_LINEA2,
  asegurarEspacio,
  registrarFuentesInstitucionales,
  resolverRutaLogo,
  sanearParaNombreArchivo,
} from '../../../../common/utils/reportePdfBase';

const COLOR_NEGATIVO = '#B00020';

function dibujarTablaDesglose(
  doc: PDFKit.PDFDocument,
  yInicial: number,
  titulo: string,
  grupo: GrupoBalance,
): number {
  let y = asegurarEspacio(doc, yInicial, 70);
  doc.fontSize(12).fillColor(COLOR_TEXTO).font('Helvetica-Bold').text(titulo, MARGEN_IZQ, y);
  y += 20;

  doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
  doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
  doc.text('Concepto', MARGEN_IZQ + 10, y + 5, { width: 300 });
  doc.text('Monto', 402, y + 5, { width: 120, align: 'right' });
  y += 28;

  doc.font('Helvetica');
  for (const item of grupo.desglose) {
    y = asegurarEspacio(doc, y);
    doc.fontSize(10).fillColor(COLOR_TEXTO);
    doc.text(item.concepto, MARGEN_IZQ + 10, y, { width: 300 });
    doc.text(`Q${formatearMoneda(item.monto)}`, 402, y, { width: 120, align: 'right' });
    y += 18;
  }

  y = asegurarEspacio(doc, y);
  doc.strokeColor(COLOR_BORDE).lineWidth(1).moveTo(MARGEN_IZQ, y).lineTo(MARGEN_DER, y).stroke();
  y += 8;
  doc.font('Helvetica-Bold');
  doc.text('Total', MARGEN_IZQ + 10, y, { width: 300 });
  doc.text(`Q${formatearMoneda(grupo.total)}`, 402, y, { width: 120, align: 'right' });
  y += 26;

  return y;
}

export class BalanceFinancieroReporte {
  constructor(private balanceFinancieroService: BalanceFinancieroServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.balanceFinancieroService.generarDatosReporte(fechaInicio, fechaFin, idCiclo);

    const doc = new PDFDocument({ margin: MARGEN_IZQ, size: 'LETTER' });
    registrarFuentesInstitucionales(doc);

    // ===== HEADER INSTITUCIONAL =====
    const rutaLogo = resolverRutaLogo();
    if (fs.existsSync(rutaLogo)) {
      doc.image(rutaLogo, 14, 13, { width: 86 });
    }

    const anchoPagina = doc.page.width;

    doc
      .fontSize(11)
      .fillColor(COLOR_TEXTO)
      .font(FUENTE_ARIAL_NEGRITA)
      .text(NOMBRE_COLEGIO_LINEA1, 0, 61, { width: anchoPagina, align: 'center' });

    doc
      .fontSize(19)
      .fillColor(COLOR_TEXTO)
      .font(FUENTE_TIMES_NEGRITA)
      .text(NOMBRE_COLEGIO_LINEA2, 0, 80, { width: anchoPagina, align: 'center' });

    doc
      .fontSize(9.5)
      .fillColor(COLOR_TEXTO)
      .font(FUENTE_ARIAL_NEGRITA)
      .text(DIRECCION_COLEGIO, 0, 103, { width: anchoPagina, align: 'center' });

    // ===== TITULO =====
    doc
      .fontSize(17)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('REPORTE DE BALANCE FINANCIERO', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc
      .strokeColor(COLOR_TEXTO)
      .lineWidth(1.5)
      .moveTo(MARGEN_IZQ, 168)
      .lineTo(MARGEN_DER, 168)
      .stroke();

    // ===== DATOS DE LA CONSULTA =====
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('PERÍODO', MARGEN_IZQ, 180);
    doc.text('CICLO ESCOLAR', 230, 180, { width: 130, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', 380, 180, { width: 152 });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(`${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`, MARGEN_IZQ, 198, {
      width: 150,
    });
    doc.text(String(datos.ciclo.anio), 230, 198, { width: 130, align: 'center' });
    doc.text(fechaGeneracionCliente, 380, 198, { width: 152 });

    let y = 233;

    // ===== RESUMEN GENERAL =====
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('RESUMEN GENERAL', MARGEN_IZQ, y);
    y += 23;

    const anchoColumna = ANCHO_CONTENIDO / 3;
    const alturaEncabezadoBox = 24;
    const alturaValorBox = 34;
    const yBox = y;

    doc.rect(MARGEN_IZQ, yBox, ANCHO_CONTENIDO, alturaEncabezadoBox).fill(COLOR_GRIS_CLARO);
    doc
      .rect(MARGEN_IZQ, yBox, ANCHO_CONTENIDO, alturaEncabezadoBox + alturaValorBox)
      .strokeColor(COLOR_BORDE)
      .lineWidth(1)
      .stroke();
    for (let i = 1; i <= 2; i++) {
      doc
        .strokeColor(COLOR_BORDE)
        .moveTo(MARGEN_IZQ + anchoColumna * i, yBox)
        .lineTo(MARGEN_IZQ + anchoColumna * i, yBox + alturaEncabezadoBox + alturaValorBox)
        .stroke();
    }

    const etiquetasResumen = ['TOTAL INGRESOS', 'TOTAL EGRESOS', 'BALANCE NETO'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumna * i, yBox + 8, {
        width: anchoColumna,
        align: 'center',
      });
    });

    const valoresResumen = [
      `Q${formatearMoneda(datos.ingresos.total)}`,
      `Q${formatearMoneda(datos.egresos.total)}`,
      `Q${formatearMoneda(datos.balanceNeto)}`,
    ];
    doc.fontSize(16).font('Helvetica-Bold');
    valoresResumen.forEach((valor, i) => {
      doc.fillColor(i === 2 && datos.balanceNeto < 0 ? COLOR_NEGATIVO : COLOR_TEXTO);
      doc.text(valor, MARGEN_IZQ + anchoColumna * i, yBox + alturaEncabezadoBox + 10, {
        width: anchoColumna,
        align: 'center',
      });
    });

    y = yBox + alturaEncabezadoBox + alturaValorBox + 25;

    // ===== DETALLE DE INGRESOS Y EGRESOS POR CONCEPTO =====
    y = dibujarTablaDesglose(doc, y, 'DETALLE DE INGRESOS POR CONCEPTO', datos.ingresos);
    y = dibujarTablaDesglose(doc, y, 'DETALLE DE EGRESOS POR CONCEPTO', datos.egresos);

    // ===== FOOTER =====
    y = asegurarEspacio(doc, y, 40);
    y += 20;
    doc
      .fontSize(9)
      .fillColor(COLOR_GRIS)
      .font('Helvetica')
      .text('Documento generado automáticamente por el sistema.', MARGEN_IZQ, y, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    const nombreArchivo = `reporte-balance-financiero-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
