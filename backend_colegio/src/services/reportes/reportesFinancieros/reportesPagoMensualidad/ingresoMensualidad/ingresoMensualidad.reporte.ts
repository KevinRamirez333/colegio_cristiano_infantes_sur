import PDFDocument from 'pdfkit';
import fs from 'fs';
import { PagoMensualidadServiceInterface } from '../../../../interfaces/pagoMensualidad.service.interface';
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

export class IngresoMensualidadReporte {
  constructor(private pagoMensualidadService: PagoMensualidadServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.pagoMensualidadService.generarDatosReporte(
      fechaInicio,
      fechaFin,
      idCiclo,
    );

    const gradosConPagos = datos.resumenPorGrado.length;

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
      .text('REPORTE DE INGRESOS POR MENSUALIDADES', MARGEN_IZQ, 136, {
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
    doc
      .strokeColor(COLOR_BORDE)
      .moveTo(MARGEN_IZQ + anchoColumna, yBox)
      .lineTo(MARGEN_IZQ + anchoColumna, yBox + alturaEncabezadoBox + alturaValorBox)
      .stroke();
    doc
      .moveTo(MARGEN_IZQ + anchoColumna * 2, yBox)
      .lineTo(MARGEN_IZQ + anchoColumna * 2, yBox + alturaEncabezadoBox + alturaValorBox)
      .stroke();

    const etiquetasResumen = ['MENSUALIDADES PAGADAS', 'INGRESOS TOTALES', 'GRADOS CON PAGOS'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumna * i, yBox + 8, {
        width: anchoColumna,
        align: 'center',
      });
    });

    const valoresResumen = [
      String(datos.totalMensualidadesPagadas),
      `Q${formatearMoneda(datos.totalGeneral)}`,
      String(gradosConPagos),
    ];
    doc.fontSize(16).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    valoresResumen.forEach((valor, i) => {
      doc.text(valor, MARGEN_IZQ + anchoColumna * i, yBox + alturaEncabezadoBox + 10, {
        width: anchoColumna,
        align: 'center',
      });
    });

    y = yBox + alturaEncabezadoBox + alturaValorBox + 25;

    // ===== DETALLE DE INGRESOS POR GRADO =====
    y = asegurarEspacio(doc, y, 70);
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('DETALLE DE INGRESOS POR GRADO', MARGEN_IZQ, y);
    y += 20;

    const colGrado = MARGEN_IZQ + 10;
    const anchoGrado = 140;
    const colCantidad = 235;
    const anchoCantidad = 65;
    const colPrecio = 305;
    const anchoPrecio = 110;
    const colSubtotal = 420;
    const anchoSubtotal = 112;

    doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    doc.text('Grado', colGrado, y + 5, { width: anchoGrado });
    doc.text('Cantidad', colCantidad, y + 5, { width: anchoCantidad, align: 'center' });
    doc.text('Precio', colPrecio, y + 5, { width: anchoPrecio, align: 'right' });
    doc.text('Subtotal', colSubtotal, y + 5, { width: anchoSubtotal, align: 'right' });
    y += 28;

    if (datos.resumenPorGrado.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Sin pagos registrados en el rango seleccionado', MARGEN_IZQ, y);
      y += 20;
    } else {
      doc.font('Helvetica');
      for (const item of datos.resumenPorGrado) {
        y = asegurarEspacio(doc, y);
        doc.fontSize(10).fillColor(COLOR_TEXTO);
        doc.text(capitalizarTexto(item.nombre), colGrado, y, { width: anchoGrado });
        doc.text(String(item.cantidad), colCantidad, y, { width: anchoCantidad, align: 'center' });
        doc.text(`Q${formatearMoneda(item.precio)}`, colPrecio, y, { width: anchoPrecio, align: 'right' });
        doc.text(`Q${formatearMoneda(item.monto)}`, colSubtotal, y, { width: anchoSubtotal, align: 'right' });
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
      doc.text('Total general', colGrado, y, { width: anchoGrado });
      doc.text(String(datos.totalMensualidadesPagadas), colCantidad, y, { width: anchoCantidad, align: 'center' });
      doc.text(`Q${formatearMoneda(datos.totalGeneral)}`, colSubtotal, y, { width: anchoSubtotal, align: 'right' });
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

    const nombreArchivo = `reporte-mensualidades-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
