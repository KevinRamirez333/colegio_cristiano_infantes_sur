import PDFDocument from 'pdfkit';
import fs from 'fs';
import { ActividadServiceInterface } from '../../../../interfaces/actividad.service.interface';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { capitalizarTexto } from '../../../../../common/utils/capitalizarTexto';
import {
  COLOR_BORDE,
  COLOR_GRIS,
  COLOR_GRIS_CLARO,
  COLOR_TEXTO,
  DIRECCION_COLEGIO,
  FUENTE_ARIAL_NEGRITA,
  FUENTE_TIMES_NEGRITA,
  MARGEN_IZQ,
  NOMBRE_COLEGIO_LINEA1,
  NOMBRE_COLEGIO_LINEA2,
  registrarFuentesInstitucionales,
  resolverRutaLogo,
  sanearParaNombreArchivo,
} from '../../../../../common/utils/reportePdfBase';

const ANCHO_NOMBRE = 200;
const ANCHO_TIPO = 100;
const ANCHO_FECHA = 90;
const ANCHO_HORA = 75;
const ANCHO_MONTO = 90;

function textoEstado(estado: 'activa' | 'anulada' | 'finalizada'): string {
  if (estado === 'activa') return 'Activa';
  if (estado === 'finalizada') return 'Finalizada';
  return 'Anulada';
}

export class ActividadesProgramadasReporte {
  constructor(private actividadService: ActividadServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.actividadService.generarDatosReporte(fechaInicio, fechaFin, idCiclo);

    // Horizontal: 6 columnas (Nombre / Tipo / Fecha / Hora / Monto / Estado) no caben
    // cómodas en los 452pt de contenido de una hoja carta vertical, mismo criterio que
    // el reporte de Entrega de Documentación.
    const doc = new PDFDocument({ margin: MARGEN_IZQ, size: 'LETTER', layout: 'landscape' });
    registrarFuentesInstitucionales(doc);

    const margenDerecho = doc.page.width - MARGEN_IZQ;
    const anchoContenido = margenDerecho - MARGEN_IZQ;
    const anchoPagina = doc.page.width;
    const anchoEstado = anchoContenido - ANCHO_NOMBRE - ANCHO_TIPO - ANCHO_FECHA - ANCHO_HORA - ANCHO_MONTO;

    // ===== HEADER INSTITUCIONAL =====
    const rutaLogo = resolverRutaLogo();
    if (fs.existsSync(rutaLogo)) {
      doc.image(rutaLogo, 14, 13, { width: 86 });
    }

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
      .text('REPORTE DE ACTIVIDADES PROGRAMADAS', MARGEN_IZQ, 136, {
        width: anchoContenido,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(margenDerecho, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    const anchoColumnaDatos = anchoContenido / 3;
    const xPeriodo = MARGEN_IZQ;
    const xCiclo = MARGEN_IZQ + anchoColumnaDatos;
    const xFecha = MARGEN_IZQ + anchoColumnaDatos * 2;

    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('PERÍODO', xPeriodo, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('CICLO ESCOLAR', xCiclo, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', xFecha, 180, { width: anchoColumnaDatos, align: 'center' });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(`${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`, xPeriodo, 198, {
      width: anchoColumnaDatos,
      align: 'center',
    });
    doc.text(String(datos.anioCiclo), xCiclo, 198, { width: anchoColumnaDatos, align: 'center' });
    doc.text(fechaGeneracionCliente, xFecha, 198, { width: anchoColumnaDatos, align: 'center' });

    let y = 228;

    // ===== RESUMEN GENERAL =====
    doc.fontSize(12).fillColor(COLOR_TEXTO).font('Helvetica-Bold').text('RESUMEN GENERAL', MARGEN_IZQ, y);
    y += 23;

    const anchoColumnaResumen = anchoContenido / 4;
    const alturaEncabezadoBox = 24;
    const alturaValorBox = 34;
    const yBox = y;

    doc.rect(MARGEN_IZQ, yBox, anchoContenido, alturaEncabezadoBox).fill(COLOR_GRIS_CLARO);
    doc
      .rect(MARGEN_IZQ, yBox, anchoContenido, alturaEncabezadoBox + alturaValorBox)
      .strokeColor(COLOR_BORDE)
      .lineWidth(1)
      .stroke();
    for (let i = 1; i <= 3; i++) {
      doc
        .strokeColor(COLOR_BORDE)
        .moveTo(MARGEN_IZQ + anchoColumnaResumen * i, yBox)
        .lineTo(MARGEN_IZQ + anchoColumnaResumen * i, yBox + alturaEncabezadoBox + alturaValorBox)
        .stroke();
    }

    const etiquetasResumen = ['TOTAL DE ACTIVIDADES', 'ACTIVAS', 'FINALIZADAS', 'ANULADAS'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumnaResumen * i, yBox + 8, {
        width: anchoColumnaResumen,
        align: 'center',
      });
    });

    const valoresResumen = [
      String(datos.resumen.totalRegistros),
      String(datos.resumen.activas),
      String(datos.resumen.finalizadas),
      String(datos.resumen.anuladas),
    ];
    doc.fontSize(16).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    valoresResumen.forEach((valor, i) => {
      doc.text(valor, MARGEN_IZQ + anchoColumnaResumen * i, yBox + alturaEncabezadoBox + 10, {
        width: anchoColumnaResumen,
        align: 'center',
      });
    });

    y = yBox + alturaEncabezadoBox + alturaValorBox + 25;

    // ===== DETALLE =====
    if (y + 70 > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      y = doc.page.margins.top;
    }
    doc.fontSize(12).fillColor(COLOR_TEXTO).font('Helvetica-Bold').text('DETALLE DE ACTIVIDADES', MARGEN_IZQ, y);
    y += 20;

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, anchoContenido, 20).fill(COLOR_GRIS_CLARO);
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      let x = MARGEN_IZQ;
      doc.text('Nombre', x + 8, y + 6, { width: ANCHO_NOMBRE - 8, lineBreak: false });
      x += ANCHO_NOMBRE;
      doc.text('Tipo', x, y + 6, { width: ANCHO_TIPO, lineBreak: false });
      x += ANCHO_TIPO;
      doc.text('Fecha', x, y + 6, { width: ANCHO_FECHA, align: 'center', lineBreak: false });
      x += ANCHO_FECHA;
      doc.text('Hora', x, y + 6, { width: ANCHO_HORA, align: 'center', lineBreak: false });
      x += ANCHO_HORA;
      doc.text('Monto', x, y + 6, { width: ANCHO_MONTO - 10, align: 'right', lineBreak: false });
      x += ANCHO_MONTO;
      doc.text('Estado', x, y + 6, { width: anchoEstado, align: 'center', lineBreak: false });
      y += 28;
    }

    dibujarEncabezadoTabla();

    if (datos.filas.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Sin actividades programadas en el rango seleccionado', MARGEN_IZQ, y);
      y += 20;
    } else {
      doc.font('Helvetica');
      for (const fila of datos.filas) {
        if (y + 18 > doc.page.height - doc.page.margins.bottom) {
          doc.addPage();
          y = doc.page.margins.top;
          dibujarEncabezadoTabla();
          doc.font('Helvetica');
        }
        doc.fontSize(9.5).fillColor(COLOR_TEXTO);
        let x = MARGEN_IZQ;
        doc.text(capitalizarTexto(fila.nombre), x + 8, y, { width: ANCHO_NOMBRE - 8 });
        x += ANCHO_NOMBRE;
        doc.text(capitalizarTexto(fila.tipo), x, y, { width: ANCHO_TIPO });
        x += ANCHO_TIPO;
        doc.text(fila.fechaActividad ? formatearFecha(fila.fechaActividad) : '—', x, y, {
          width: ANCHO_FECHA,
          align: 'center',
        });
        x += ANCHO_FECHA;
        doc.text(fila.horaInicio ?? '—', x, y, { width: ANCHO_HORA, align: 'center' });
        x += ANCHO_HORA;
        doc.text(`Q${formatearMoneda(fila.monto)}`, x, y, { width: ANCHO_MONTO - 10, align: 'right' });
        x += ANCHO_MONTO;
        doc.text(textoEstado(fila.estado), x, y, { width: anchoEstado, align: 'center' });

        y += 18;
        doc
          .strokeColor(COLOR_BORDE)
          .lineWidth(0.5)
          .moveTo(MARGEN_IZQ, y - 4)
          .lineTo(margenDerecho, y - 4)
          .stroke();
      }
    }

    // ===== FOOTER =====
    if (y + 40 > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
      y = doc.page.margins.top;
    }
    y += 20;
    doc
      .fontSize(9)
      .fillColor(COLOR_GRIS)
      .font('Helvetica')
      .text('Documento generado automáticamente por el sistema.', MARGEN_IZQ, y, {
        width: anchoContenido,
        align: 'center',
      });

    const nombreArchivo = `actividades-programadas-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
