import PDFDocument from 'pdfkit';
import fs from 'fs';
import { MateriaServiceInterface } from '../../../../interfaces/materia.service.interface';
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

const ANCHO_NUM = 50;
const ANCHO_MATERIA = ANCHO_CONTENIDO - ANCHO_NUM;
const ALTO_ENCABEZADO = 20;
const ALTO_FILA = 18;

export class MateriasDisponiblesReporte {
  constructor(private materiaService: MateriaServiceInterface) {}

  async generarReporte(
    idGrado: number | null,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.materiaService.generarDatosReporteMateriasDisponibles(idGrado);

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
      .text('REPORTE DE MATERIAS DISPONIBLES', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(MARGEN_DER, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    const anchoColumnaDatos = ANCHO_CONTENIDO / 2;
    const xGrado = MARGEN_IZQ;
    const xFecha = MARGEN_IZQ + anchoColumnaDatos;

    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('GRADO', xGrado, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', xFecha, 180, { width: anchoColumnaDatos, align: 'center' });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    const primeraTabla = datos.tablas[0];
    const textoGrado = datos.todosLosGrados
      ? 'Todos los grados'
      : primeraTabla
        ? `${capitalizarTexto(primeraTabla.grado)} - ${capitalizarTexto(primeraTabla.nivel)}`
        : '—';
    doc.text(textoGrado, xGrado, 198, { width: anchoColumnaDatos, align: 'center' });
    doc.text(fechaGeneracionCliente, xFecha, 198, { width: anchoColumnaDatos, align: 'center' });

    let y = 228;

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, ALTO_ENCABEZADO).fill(COLOR_GRIS_CLARO);
      const yTexto = y + 6;
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      let x = MARGEN_IZQ;
      doc.text('N°', x + 6, yTexto, { width: ANCHO_NUM - 6, lineBreak: false });
      x += ANCHO_NUM;
      doc.text('Materia', x + 6, yTexto, { width: ANCHO_MATERIA - 6, lineBreak: false });
      y += ALTO_ENCABEZADO + 4;
    }

    function dibujarSubtitulo(tituloTabla: string) {
      doc
        .fontSize(11)
        .fillColor(COLOR_TEXTO)
        .font('Helvetica-Bold')
        .text(tituloTabla, MARGEN_IZQ, y, { width: ANCHO_CONTENIDO, align: 'left' });
      y += 18;
    }

    if (datos.tablas.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('No hay materias asignadas a ningún grado', MARGEN_IZQ, y);
      y += 20;
    }

    datos.tablas.forEach((tabla, indiceTabla) => {
      if (indiceTabla > 0) {
        y += 14;
      }
      y = asegurarEspacio(doc, y, ALTO_ENCABEZADO + 18 + ALTO_FILA);
      dibujarSubtitulo(`${capitalizarTexto(tabla.grado)} - ${capitalizarTexto(tabla.nivel)}`);
      dibujarEncabezadoTabla();

      if (tabla.materias.length === 0) {
        doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
        doc.text('Este grado no tiene materias asignadas', MARGEN_IZQ, y);
        y += 20;
        return;
      }

      doc.font('Helvetica');
      tabla.materias.forEach((materia, indice) => {
        if (y + ALTO_FILA > doc.page.height - doc.page.margins.bottom) {
          doc.addPage();
          y = doc.page.margins.top;
          dibujarEncabezadoTabla();
          doc.font('Helvetica');
        }
        doc.fontSize(9.5).fillColor(COLOR_TEXTO);
        let x = MARGEN_IZQ;
        doc.text(String(indice + 1), x + 6, y, { width: ANCHO_NUM - 6 });
        x += ANCHO_NUM;
        doc.text(capitalizarTexto(materia.nombre), x + 6, y, { width: ANCHO_MATERIA - 6 });

        y += ALTO_FILA;
        doc
          .strokeColor(COLOR_BORDE)
          .lineWidth(0.5)
          .moveTo(MARGEN_IZQ, y - 4)
          .lineTo(MARGEN_DER, y - 4)
          .stroke();
      });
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

    const nombreArchivo = datos.todosLosGrados
      ? 'materias-disponibles-todos-los-grados.pdf'
      : `materias-disponibles-${sanearParaNombreArchivo((primeraTabla?.grado ?? 'grado').replace(/\s+/g, '-'))}.pdf`;

    return { doc, nombreArchivo };
  }
}
