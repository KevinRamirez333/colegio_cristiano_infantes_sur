import PDFDocument from 'pdfkit';
import fs from 'fs';
import { PagoMensualidadServiceInterface } from '../../../../interfaces/pagoMensualidad.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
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

// Nombres de mes en español, igual que src/utils/meses.ts en el frontend
// (NOMBRES_MESES[0] = Enero, mes = 1 en la BD).
const NOMBRES_MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
];

export class SolvenciaMensualidadAlumnoReporte {
  constructor(private pagoMensualidadService: PagoMensualidadServiceInterface) {}

  async generarReporte(
    idAlumno: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.pagoMensualidadService.generarDatosReporteSolvencia(idAlumno, idCiclo);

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
      .text('REPORTE DE SOLVENCIA DE MENSUALIDAD', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc
      .strokeColor(COLOR_TEXTO)
      .lineWidth(1.5)
      .moveTo(MARGEN_IZQ, 168)
      .lineTo(MARGEN_DER, 168)
      .stroke();

    // ===== DATOS DEL ALUMNO =====
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('ALUMNO', MARGEN_IZQ, 180, { width: 210, align: 'center' });
    doc.text('GRADO Y SECCIÓN', 300, 180, { width: 130, align: 'center' });
    doc.text('CICLO ESCOLAR', 440, 180, { width: 92, align: 'center' });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(datos.alumno, MARGEN_IZQ, 198, { width: 210, align: 'center' });
    doc.text(`${datos.grado} — ${datos.seccion}`, 300, 198, { width: 130, align: 'center' });
    doc.text(String(datos.ciclo.anio), 440, 198, { width: 92, align: 'center' });

    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('FECHA DE GENERACIÓN', MARGEN_IZQ, 222, { width: 210, align: 'center' });
    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(fechaGeneracionCliente, MARGEN_IZQ, 236, { width: 210, align: 'center' });

    let y = 268;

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

    const etiquetasResumen = ['MESES PAGADOS', 'MESES PENDIENTES', 'TOTAL PAGADO'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumna * i, yBox + 8, {
        width: anchoColumna,
        align: 'center',
      });
    });

    const valoresResumen = [
      `${datos.mesesPagados} / ${datos.filas.length}`,
      String(datos.mesesPendientes),
      `Q${formatearMoneda(datos.totalPagado)}`,
    ];
    doc.fontSize(16).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    valoresResumen.forEach((valor, i) => {
      doc.text(valor, MARGEN_IZQ + anchoColumna * i, yBox + alturaEncabezadoBox + 10, {
        width: anchoColumna,
        align: 'center',
      });
    });

    y = yBox + alturaEncabezadoBox + alturaValorBox + 25;

    // ===== DETALLE POR MES =====
    y = asegurarEspacio(doc, y, 70);
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text(`DETALLE DE ENERO A ${(NOMBRES_MESES.at(-1) ?? '').toUpperCase()}`, MARGEN_IZQ, y);
    y += 20;

    const colMes = MARGEN_IZQ + 10;
    const anchoMes = 80;
    const colComprobante = 140;
    const anchoComprobante = 90;
    const colEstado = 235;
    const anchoEstado = 90;
    const colMonto = 335;
    const anchoMonto = 95;
    const colFecha = 430;
    const anchoFecha = 102;

    doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    doc.text('Mes', colMes, y + 5, { width: anchoMes });
    doc.text('No. Comprobante', colComprobante, y + 5, { width: anchoComprobante, align: 'center' });
    doc.text('Estado', colEstado, y + 5, { width: anchoEstado, align: 'center' });
    doc.text('Monto Pagado', colMonto, y + 5, { width: anchoMonto, align: 'right' });
    doc.text('Fecha de Pago', colFecha, y + 5, { width: anchoFecha, align: 'right' });
    y += 28;

    doc.font('Helvetica');
    for (const fila of datos.filas) {
      y = asegurarEspacio(doc, y);
      const pagado = fila.estado === 'pagado';
      doc.fontSize(10).fillColor(COLOR_TEXTO);
      doc.text(NOMBRES_MESES[fila.mes - 1] ?? `Mes ${fila.mes}`, colMes, y, { width: anchoMes });
      doc.text(fila.numero_comprobante ?? '—', colComprobante, y, { width: anchoComprobante, align: 'center' });
      doc
        .fillColor(pagado ? '#1a7a3c' : '#b02a2a')
        .font('Helvetica-Bold')
        .text(pagado ? 'PAGADO' : 'PENDIENTE', colEstado, y, { width: anchoEstado, align: 'center' });
      doc.fillColor(COLOR_TEXTO).font('Helvetica');
      doc.text(pagado ? `Q${formatearMoneda(fila.monto_pagado ?? 0)}` : '—', colMonto, y, {
        width: anchoMonto,
        align: 'right',
      });
      doc.text(fila.fecha ? formatearFecha(fila.fecha) : '—', colFecha, y, { width: anchoFecha, align: 'right' });
      y += 18;
    }
    y = asegurarEspacio(doc, y);
    doc
      .strokeColor(COLOR_BORDE)
      .lineWidth(1)
      .moveTo(MARGEN_IZQ, y)
      .lineTo(MARGEN_DER, y)
      .stroke();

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

    const nombreArchivo = `reporte-solvencia-mensualidad-${sanearParaNombreArchivo(idAlumno)}.pdf`;

    return { doc, nombreArchivo };
  }
}
