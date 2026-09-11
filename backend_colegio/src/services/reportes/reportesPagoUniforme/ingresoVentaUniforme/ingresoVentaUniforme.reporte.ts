import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { PagoUniformeServiceInterface } from '../../../interfaces/pagoUniforme.service.interface';
import { formatearMoneda } from '../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../common/utils/formatearFecha';

const NOMBRE_COLEGIO = 'Colegio Cristiano Infantes del Sur';
const COLOR_TITULO = '#1F3A5F';
const COLOR_LINEA = '#D6DCE5';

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

    const doc = new PDFDocument({ margin: 50, size: 'A4' });

    // ===== HEADER INSTITUCIONAL =====
    const rutaLogo = resolverRutaLogo();
    if (fs.existsSync(rutaLogo)) {
      doc.image(rutaLogo, 50, 35, { width: 55 });
    }

    doc
      .fontSize(14)
      .fillColor(COLOR_TITULO)
      .font('Helvetica-Bold')
      .text(NOMBRE_COLEGIO, 115, 42);

    doc
      .fontSize(9)
      .fillColor('#666')
      .font('Helvetica')
      .text('Escuintla, Guatemala', 115, 60);

    // ===== TITULO =====
    doc
      .fontSize(18)
      .fillColor(COLOR_TITULO)
      .font('Helvetica-Bold')
      .text('Reporte de Ingresos por Venta de Uniformes', 0, 105, { align: 'center' });

    doc
      .strokeColor(COLOR_TITULO)
      .lineWidth(2)
      .moveTo(50, 140)
      .lineTo(550, 140)
      .stroke();

    // ===== DATOS DE LA CONSULTA =====
    doc.fillColor('#000').fontSize(10);

    doc.font('Helvetica-Bold').text('Desde:', 50, 155);
    doc.font('Helvetica').text(formatearFecha(fechaInicio), 95, 155);

    doc.font('Helvetica-Bold').text('Hasta:', 220, 155);
    doc.font('Helvetica').text(formatearFecha(fechaFin), 265, 155);

    doc.font('Helvetica-Bold').text('Ciclo:', 390, 155);
    doc
      .font('Helvetica')
      .text(
        `${datos.ciclo.anio}${datos.ciclo.descripcion ? ' - ' + datos.ciclo.descripcion : ''}`,
        425,
        155,
      );

    doc
      .fontSize(9)
      .fillColor('#666')
      .text(`Generado el: ${fechaGeneracionCliente}`, 50, 175);

    doc.fillColor('#000');

    let y = 205;

    // ===== RESUMEN POR UNIFORME =====
    doc.fontSize(13).font('Helvetica-Bold').text('Resumen por uniforme', 50, y);
    y += 20;
    doc.strokeColor(COLOR_LINEA).lineWidth(1).moveTo(50, y).lineTo(550, y).stroke();
    y += 10;

    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Uniforme', 50, y);
    doc.text('Cantidad vendida', 290, y, { width: 120, align: 'right' });
    doc.text('Monto total', 420, y, { width: 130, align: 'right' });
    y += 16;
    doc.strokeColor(COLOR_LINEA).moveTo(50, y).lineTo(550, y).stroke();
    y += 8;

    if (datos.resumenPorUniforme.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor('#666');
      doc.text('Sin pagos registrados en el rango seleccionado', 50, y);
      y += 20;
    } else {
      doc.font('Helvetica');
      for (const item of datos.resumenPorUniforme) {
        y = asegurarEspacio(doc, y);
        doc.fontSize(10).fillColor('#000');
        doc.text(item.nombre, 50, y, { width: 230 });
        doc.text(String(item.cantidad), 290, y, { width: 120, align: 'right' });
        doc.text(`Q${formatearMoneda(item.monto)}`, 420, y, { width: 130, align: 'right' });
        y += 18;
      }
      y = asegurarEspacio(doc, y);
      doc.strokeColor(COLOR_LINEA).moveTo(50, y).lineTo(550, y).stroke();
      y += 8;
      doc.font('Helvetica-Bold');
      doc.text('Total general', 50, y, { width: 230 });
      doc.text(`Q${formatearMoneda(datos.totalGeneral)}`, 420, y, { width: 130, align: 'right' });
      y += 26;
    }

    // ===== DETALLE DE PAGOS =====
    y = asegurarEspacio(doc, y, 70);
    doc.fontSize(13).fillColor('#000').font('Helvetica-Bold').text('Detalle de pagos', 50, y);
    y += 20;
    doc.strokeColor(COLOR_LINEA).lineWidth(1).moveTo(50, y).lineTo(550, y).stroke();
    y += 10;

    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Fecha', 50, y);
    doc.text('Encargado', 150, y, { width: 270 });
    doc.text('Total', 420, y, { width: 130, align: 'right' });
    y += 16;
    doc.strokeColor(COLOR_LINEA).moveTo(50, y).lineTo(550, y).stroke();
    y += 8;

    if (datos.pagos.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor('#666');
      doc.text('Sin pagos registrados en el rango seleccionado', 50, y);
      y += 20;
    } else {
      doc.font('Helvetica');
      for (const pago of datos.pagos) {
        y = asegurarEspacio(doc, y);
        doc.fontSize(10).fillColor('#000');
        doc.text(formatearFecha(pago.fecha), 50, y);
        doc.text(pago.encargado ?? '', 150, y, { width: 270 });
        doc.text(`Q${formatearMoneda(pago.total ?? 0)}`, 420, y, { width: 130, align: 'right' });
        y += 18;
      }
      y = asegurarEspacio(doc, y);
      doc.strokeColor(COLOR_LINEA).moveTo(50, y).lineTo(550, y).stroke();
      y += 8;
      doc.font('Helvetica-Bold');
      doc.text('Total general', 50, y, { width: 270 });
      doc.text(`Q${formatearMoneda(datos.totalGeneral)}`, 420, y, { width: 130, align: 'right' });
      y += 26;
    }

    // ===== FOOTER =====
    y = asegurarEspacio(doc, y, 50);
    doc.strokeColor(COLOR_LINEA).lineWidth(1).moveTo(50, y).lineTo(550, y).stroke();
    y += 15;
    doc
      .fontSize(9)
      .fillColor('#777')
      .font('Helvetica')
      .text('Documento generado automáticamente por el sistema.', 50, y, { align: 'center' });
    y += 14;
    doc.text(`Fecha de impresión: ${fechaGeneracionCliente}`, 50, y, { align: 'center' });

    const nombreArchivo = `reporte-uniformes-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
