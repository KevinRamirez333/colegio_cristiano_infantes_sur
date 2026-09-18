import PDFDocument from 'pdfkit';
import fs from 'fs';
import { RecepcionServiceInterface } from '../../../../interfaces/recepcion.service.interface';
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

const ANCHO_TURNO = 130;
const ANCHO_CATEDRATICO = ANCHO_CONTENIDO - ANCHO_TURNO;

function textoTurno(turno: 'entrada' | 'salida' | 'ambos'): string {
  if (turno === 'entrada') return 'Entrada';
  if (turno === 'salida') return 'Salida';
  return 'Ambos';
}

export class TurnosRecepcionReporte {
  constructor(private recepcionService: RecepcionServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.recepcionService.generarDatosReporteTurnos(fechaInicio, fechaFin);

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
      .text('REPORTE DE TURNOS DE RECEPCIÓN ESTUDIANTIL', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(MARGEN_DER, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    const anchoColumnaDatos = ANCHO_CONTENIDO / 2;
    const xPeriodo = MARGEN_IZQ;
    const xFecha = MARGEN_IZQ + anchoColumnaDatos;

    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('PERÍODO', xPeriodo, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', xFecha, 180, { width: anchoColumnaDatos, align: 'center' });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(`${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`, xPeriodo, 198, {
      width: anchoColumnaDatos,
      align: 'center',
    });
    doc.text(fechaGeneracionCliente, xFecha, 198, { width: anchoColumnaDatos, align: 'center' });

    let y = 228;

    function dibujarSubtitulo(semana: { semanaInicio: string | Date; semanaFin: string | Date }) {
      doc
        .fontSize(11)
        .fillColor(COLOR_TEXTO)
        .font('Helvetica-Bold')
        .text(`Semana: ${formatearFecha(semana.semanaInicio)} al ${formatearFecha(semana.semanaFin)}`, MARGEN_IZQ, y, {
          width: ANCHO_CONTENIDO,
          align: 'left',
        });
      y += 18;
    }

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      let x = MARGEN_IZQ;
      doc.text('Catedrático', x + 8, y + 6, { width: ANCHO_CATEDRATICO - 8, lineBreak: false });
      x += ANCHO_CATEDRATICO;
      doc.text('Turno', x, y + 6, { width: ANCHO_TURNO, align: 'center', lineBreak: false });
      y += 28;
    }

    if (datos.semanas.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('No hay catedráticos de recepción registrados para el rango seleccionado', MARGEN_IZQ, y);
      y += 20;
    }

    datos.semanas.forEach((semana, indiceSemana) => {
      if (indiceSemana > 0) {
        y += 14;
      }
      y = asegurarEspacio(doc, y, 18 + 20 + 28 + 18);
      dibujarSubtitulo(semana);
      dibujarEncabezadoTabla();

      doc.font('Helvetica');
      for (const catedratico of semana.catedraticos) {
        if (y + 18 > doc.page.height - doc.page.margins.bottom) {
          doc.addPage();
          y = doc.page.margins.top;
          dibujarEncabezadoTabla();
          doc.font('Helvetica');
        }
        doc.fontSize(9.5).fillColor(COLOR_TEXTO);
        let x = MARGEN_IZQ;
        doc.text(capitalizarTexto(catedratico.nombreCompleto), x + 8, y, { width: ANCHO_CATEDRATICO - 8 });
        x += ANCHO_CATEDRATICO;
        doc.text(textoTurno(catedratico.turno), x, y, { width: ANCHO_TURNO, align: 'center' });

        y += 18;
        doc
          .strokeColor(COLOR_BORDE)
          .lineWidth(0.5)
          .moveTo(MARGEN_IZQ, y - 4)
          .lineTo(MARGEN_DER, y - 4)
          .stroke();
      }
    });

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

    const nombreArchivo = `turnos-recepcion-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
