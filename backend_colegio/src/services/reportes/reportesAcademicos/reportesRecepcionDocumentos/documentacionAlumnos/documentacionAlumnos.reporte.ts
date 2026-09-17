import PDFDocument from 'pdfkit';
import fs from 'fs';
import { RecepcionDocumentoServiceInterface } from '../../../../interfaces/recepcionDocumento.service.interface';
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

const ANCHO_ALUMNO = 145;
const ANCHO_DOCUMENTO = 120;
const ANCHO_FECHA = 105;
const ANCHO_ESTADO = ANCHO_CONTENIDO - ANCHO_ALUMNO - ANCHO_DOCUMENTO - ANCHO_FECHA;

function textoEstado(estado: 'pendiente' | 'recibido' | 'incompleto'): string {
  if (estado === 'recibido') return 'Recibido';
  if (estado === 'incompleto') return 'Incompleto';
  return 'Pendiente';
}

export class DocumentacionAlumnosReporte {
  constructor(private recepcionDocumentoService: RecepcionDocumentoServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.recepcionDocumentoService.generarDatosReporte(fechaInicio, fechaFin, idCiclo);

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
      .text('REPORTE DE RECEPCIÓN DE DOCUMENTACIÓN', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(MARGEN_DER, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    const anchoColumnaDatos = ANCHO_CONTENIDO / 3;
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

    const anchoColumnaResumen = ANCHO_CONTENIDO / 4;
    const alturaEncabezadoBox = 24;
    const alturaValorBox = 34;
    const yBox = y;

    doc.rect(MARGEN_IZQ, yBox, ANCHO_CONTENIDO, alturaEncabezadoBox).fill(COLOR_GRIS_CLARO);
    doc
      .rect(MARGEN_IZQ, yBox, ANCHO_CONTENIDO, alturaEncabezadoBox + alturaValorBox)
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

    const etiquetasResumen = ['TOTAL DE REGISTROS', 'RECIBIDOS', 'PENDIENTES', 'INCOMPLETOS'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumnaResumen * i, yBox + 8, {
        width: anchoColumnaResumen,
        align: 'center',
      });
    });

    const valoresResumen = [
      String(datos.resumen.totalRegistros),
      String(datos.resumen.recibidos),
      String(datos.resumen.pendientes),
      String(datos.resumen.incompletos),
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
    y = asegurarEspacio(doc, y, 70);
    doc.fontSize(12).fillColor(COLOR_TEXTO).font('Helvetica-Bold').text('DETALLE POR ALUMNO', MARGEN_IZQ, y);
    y += 20;

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
      // fontSize más chico y lineBreak: false en cada celda: "Fecha de Recepción" a 9.5pt
      // no cabía en una sola línea dentro de su columna y se salía del encabezado.
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      let x = MARGEN_IZQ;
      doc.text('Alumno', x + 10, y + 6, { width: ANCHO_ALUMNO - 10, lineBreak: false });
      x += ANCHO_ALUMNO;
      doc.text('Documento', x, y + 6, { width: ANCHO_DOCUMENTO, lineBreak: false });
      x += ANCHO_DOCUMENTO;
      doc.text('Fecha de Recepción', x, y + 6, { width: ANCHO_FECHA, align: 'center', lineBreak: false });
      x += ANCHO_FECHA;
      doc.text('Estado', x, y + 6, { width: ANCHO_ESTADO, align: 'center', lineBreak: false });
      y += 28;
    }

    dibujarEncabezadoTabla();

    if (datos.filas.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Sin registros en el rango seleccionado', MARGEN_IZQ, y);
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
        doc.text(capitalizarTexto(fila.alumno), x + 10, y, { width: ANCHO_ALUMNO - 10 });
        x += ANCHO_ALUMNO;
        doc.text(capitalizarTexto(fila.documento), x, y, { width: ANCHO_DOCUMENTO });
        x += ANCHO_DOCUMENTO;
        doc.text(fila.fechaRecepcion ? formatearFecha(fila.fechaRecepcion) : '—', x, y, {
          width: ANCHO_FECHA,
          align: 'center',
        });
        x += ANCHO_FECHA;
        doc.text(textoEstado(fila.estado), x, y, { width: ANCHO_ESTADO, align: 'center' });

        y += 18;
        doc
          .strokeColor(COLOR_BORDE)
          .lineWidth(0.5)
          .moveTo(MARGEN_IZQ, y - 4)
          .lineTo(MARGEN_DER, y - 4)
          .stroke();
      }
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

    const nombreArchivo = `recepcion-documentacion-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
