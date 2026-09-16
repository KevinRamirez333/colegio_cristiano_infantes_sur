import PDFDocument from 'pdfkit';
import fs from 'fs';
import { PagoUniformeServiceInterface } from '../../../../interfaces/pagoUniforme.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
import { capitalizarTexto } from '../../../../../common/utils/capitalizarTexto';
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
} from '../../../../../common/utils/reportePdfBase';

export class IngresoVentaUniformeReporte {
  constructor(private pagoUniformeService: PagoUniformeServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.pagoUniformeService.generarDatosReporte(
      fechaInicio,
      fechaFin,
      idCiclo,
    );

    const unidadesVendidas = datos.resumenPorUniforme.reduce((acc, item) => acc + item.cantidad, 0);
    const tiposUniforme = datos.resumenPorUniforme.length;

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
      .text('REPORTE DE INGRESOS POR VENTA DE UNIFORMES', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc
      .fontSize(10)
      .fillColor(COLOR_GRIS)
      .font('Helvetica')
      .text(
        `Resumen de ventas correspondientes al ciclo escolar ${datos.ciclo.anio}`,
        MARGEN_IZQ,
        160,
        {
          width: ANCHO_CONTENIDO,
          align: 'center',
        },
      );

    doc
      .strokeColor(COLOR_TEXTO)
      .lineWidth(1.5)
      .moveTo(MARGEN_IZQ, 182)
      .lineTo(MARGEN_DER, 182)
      .stroke();

    // ===== DATOS DE LA CONSULTA =====
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('PERÍODO', MARGEN_IZQ, 194);
    doc.text('CICLO ESCOLAR', 230, 194, { width: 130, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', 380, 194, { width: 152 });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(`${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`, MARGEN_IZQ, 212, {
      width: 150,
    });
    doc.text(String(datos.ciclo.anio), 230, 212, { width: 130, align: 'center' });
    doc.text(fechaGeneracionCliente, 380, 212, { width: 152 });

    let y = 247;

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
    doc
      .strokeColor(COLOR_BORDE)
      .moveTo(MARGEN_IZQ + anchoColumna, yBox)
      .lineTo(MARGEN_IZQ + anchoColumna, yBox + alturaEncabezadoBox + alturaValorBox)
      .stroke();
    doc
      .moveTo(MARGEN_IZQ + anchoColumna * 2, yBox)
      .lineTo(MARGEN_IZQ + anchoColumna * 2, yBox + alturaEncabezadoBox + alturaValorBox)
      .stroke();

    const etiquetasResumen = ['UNIDADES VENDIDAS', 'INGRESOS TOTALES', 'TIPOS DE UNIFORME'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumna * i, yBox + 8, {
        width: anchoColumna,
        align: 'center',
      });
    });

    const valoresResumen = [
      String(unidadesVendidas),
      `Q${formatearMoneda(datos.totalGeneral)}`,
      String(tiposUniforme),
    ];
    doc.fontSize(16).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    valoresResumen.forEach((valor, i) => {
      doc.text(valor, MARGEN_IZQ + anchoColumna * i, yBox + alturaEncabezadoBox + 10, {
        width: anchoColumna,
        align: 'center',
      });
    });

    y = yBox + alturaEncabezadoBox + alturaValorBox + 25;

    // ===== DETALLE DE VENTAS POR UNIFORME =====
    y = asegurarEspacio(doc, y, 70);
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('DETALLE DE VENTAS POR UNIFORME', MARGEN_IZQ, y);
    y += 20;

    doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    doc.text('Uniforme', MARGEN_IZQ + 10, y + 5, { width: 185 });
    doc.text('Cantidad vendida', 282, y + 5, { width: 110, align: 'right' });
    doc.text('Monto total', 402, y + 5, { width: 120, align: 'right' });
    y += 28;

    if (datos.resumenPorUniforme.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Sin pagos registrados en el rango seleccionado', MARGEN_IZQ, y);
      y += 20;
    } else {
      doc.font('Helvetica');
      for (const item of datos.resumenPorUniforme) {
        y = asegurarEspacio(doc, y);
        doc.fontSize(10).fillColor(COLOR_TEXTO);
        doc.text(capitalizarTexto(item.nombre), MARGEN_IZQ + 10, y, { width: 185 });
        doc.text(String(item.cantidad), 282, y, { width: 110, align: 'center' });
        doc.text(`Q${formatearMoneda(item.monto)}`, 402, y, { width: 120, align: 'right' });
        y += 18;
      }
      y = asegurarEspacio(doc, y);
      doc
        .strokeColor(COLOR_BORDE)
        .lineWidth(1)
        .moveTo(MARGEN_IZQ, y)
        .lineTo(MARGEN_DER, y)
        .stroke();
      y += 8;
      doc.font('Helvetica-Bold');
      doc.text('Total general', MARGEN_IZQ + 10, y, { width: 185 });
      doc.text(`Q${formatearMoneda(datos.totalGeneral)}`, 402, y, { width: 120, align: 'right' });
      y += 26;
    }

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

    const nombreArchivo = `reporte-uniformes-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
