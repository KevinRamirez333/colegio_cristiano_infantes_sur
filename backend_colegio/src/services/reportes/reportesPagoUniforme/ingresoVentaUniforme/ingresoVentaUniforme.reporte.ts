import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { PagoUniformeServiceInterface } from '../../../interfaces/pagoUniforme.service.interface';
import { formatearMoneda } from '../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../common/utils/formatearFecha';

const NOMBRE_COLEGIO_LINEA1 = 'COLEGIO CRISTIANO';
const NOMBRE_COLEGIO_LINEA2 = '“INFANTES DEL SUR”';
const DIRECCION_COLEGIO = 'COLONIA LAS GOLONDRINAS, ESCUINTLA';

const COLOR_TEXTO = '#000000';
const COLOR_GRIS = '#595959';
const COLOR_GRIS_CLARO = '#F0F0F0';
const COLOR_BORDE = '#D0D0D0';

const MARGEN_IZQ = 50;
const MARGEN_DER = 550;
const ANCHO_CONTENIDO = MARGEN_DER - MARGEN_IZQ;

function resolverRutaLogo(): string {
  const rutaPorDefecto = path.join(__dirname, '../../../../assets/logo_colegio.jpeg');
  const candidatos = [
    rutaPorDefecto,
    path.join(process.cwd(), 'src/assets/logo_colegio.jpeg'),
    path.join(process.cwd(), 'dist/assets/logo_colegio.jpeg'),
  ];
  return candidatos.find((ruta) => fs.existsSync(ruta)) ?? rutaPorDefecto;
}

function asegurarEspacio(doc: PDFKit.PDFDocument, y: number, alturaNecesaria = 40): number {
  if (y + alturaNecesaria > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
    return doc.page.margins.top;
  }
  return y;
}

function sanearParaNombreArchivo(valor: string): string {
  return valor.replace(/[^A-Za-z0-9_-]/g, '');
}

export class IngresoVentaUniformeReporte {
  constructor(private pagoUniformeService: PagoUniformeServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.pagoUniformeService.generarDatosReporte(fechaInicio, fechaFin, idCiclo);

    const unidadesVendidas = datos.resumenPorUniforme.reduce((acc, item) => acc + item.cantidad, 0);
    const tiposUniforme = datos.resumenPorUniforme.length;

    const doc = new PDFDocument({ margin: MARGEN_IZQ, size: 'A4' });

    // ===== HEADER INSTITUCIONAL =====
    const rutaLogo = resolverRutaLogo();
    if (fs.existsSync(rutaLogo)) {
      doc.image(rutaLogo, MARGEN_IZQ, 40, { width: 80 });
    }

    const xTextoHeader = MARGEN_IZQ + 95;
    const anchoTextoHeader = MARGEN_DER - xTextoHeader;

    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text(NOMBRE_COLEGIO_LINEA1, xTextoHeader, 48, { width: anchoTextoHeader, align: 'center' });

    doc
      .fontSize(18)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text(NOMBRE_COLEGIO_LINEA2, xTextoHeader, 63, { width: anchoTextoHeader, align: 'center' });

    doc
      .fontSize(9)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text(DIRECCION_COLEGIO, xTextoHeader, 90, { width: anchoTextoHeader, align: 'center' });

    // ===== TITULO =====
    doc
      .fontSize(16)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('REPORTE DE INGRESOS POR VENTA DE UNIFORMES', MARGEN_IZQ, 135, {
        width: ANCHO_CONTENIDO,
      });

    doc
      .fontSize(10)
      .fillColor(COLOR_GRIS)
      .font('Helvetica')
      .text(`Resumen de ventas correspondientes al ciclo escolar ${datos.ciclo.anio}`, MARGEN_IZQ, 158, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc
      .strokeColor(COLOR_TEXTO)
      .lineWidth(1.5)
      .moveTo(MARGEN_IZQ, 178)
      .lineTo(MARGEN_DER, 178)
      .stroke();

    // ===== DATOS DE LA CONSULTA =====
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('PERÍODO', MARGEN_IZQ, 190);
    doc.text('CICLO ESCOLAR', 230, 190);
    doc.text('FECHA DE GENERACIÓN', 380, 190, { width: 170 });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(`${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`, MARGEN_IZQ, 205, {
      width: 170,
    });
    doc.text(
      `${datos.ciclo.anio}${datos.ciclo.descripcion ? ' - ' + datos.ciclo.descripcion : ''}`,
      230,
      205,
      { width: 140 },
    );
    doc.text(fechaGeneracionCliente, 380, 205, { width: 170 });

    let y = 235;

    // ===== RESUMEN GENERAL =====
    doc.fontSize(12).fillColor(COLOR_TEXTO).font('Helvetica-Bold').text('RESUMEN GENERAL', MARGEN_IZQ, y);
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

    const valoresResumen = [String(unidadesVendidas), `Q${formatearMoneda(datos.totalGeneral)}`, String(tiposUniforme)];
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
    doc.text('Uniforme', MARGEN_IZQ + 10, y + 5, { width: 230 });
    doc.text('Cantidad vendida', 290, y + 5, { width: 120, align: 'right' });
    doc.text('Monto total', 420, y + 5, { width: 120, align: 'right' });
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
        doc.text(item.nombre, MARGEN_IZQ + 10, y, { width: 230 });
        doc.text(String(item.cantidad), 290, y, { width: 120, align: 'right' });
        doc.text(`Q${formatearMoneda(item.monto)}`, 420, y, { width: 120, align: 'right' });
        y += 18;
      }
      y = asegurarEspacio(doc, y);
      doc.strokeColor(COLOR_BORDE).lineWidth(1).moveTo(MARGEN_IZQ, y).lineTo(MARGEN_DER, y).stroke();
      y += 8;
      doc.font('Helvetica-Bold');
      doc.text('Total general', MARGEN_IZQ + 10, y, { width: 230 });
      doc.text(`Q${formatearMoneda(datos.totalGeneral)}`, 420, y, { width: 120, align: 'right' });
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
