import PDFDocument from 'pdfkit';
import fs from 'fs';
import { InscripcionServiceInterface } from '../../../../interfaces/inscripcion.service.interface';
import { capitalizarTexto } from '../../../../../common/utils/capitalizarTexto';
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

const ANCHO_CODIGO = 55;
const ANCHO_NOMBRE = 145;
const ANCHO_CUI = 90;
const ANCHO_FECHA_NAC = 85;
const ANCHO_GENERO = ANCHO_CONTENIDO - ANCHO_CODIGO - ANCHO_NOMBRE - ANCHO_CUI - ANCHO_FECHA_NAC;
const ALTO_ENCABEZADO = 20;
const ALTO_FILA = 18;

function textoGenero(genero: 'M' | 'F' | null): string {
  if (genero === 'M') return 'Masculino';
  if (genero === 'F') return 'Femenino';
  return '—';
}

export class AlumnosInscritosReporte {
  constructor(private inscripcionService: InscripcionServiceInterface) {}

  async generarReporte(
    idGrado: number,
    idGradoSeccion: number | null,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.inscripcionService.generarDatosReporteAlumnosInscritos(idGrado, idGradoSeccion);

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
      .text('REPORTE DE ALUMNOS INSCRITOS', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(MARGEN_DER, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    const anchoColumnaDatos = ANCHO_CONTENIDO / 3;
    const xGrado = MARGEN_IZQ;
    const xCiclo = MARGEN_IZQ + anchoColumnaDatos;
    const xFecha = MARGEN_IZQ + anchoColumnaDatos * 2;

    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('GRADO', xGrado, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('CICLO', xCiclo, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', xFecha, 180, { width: anchoColumnaDatos, align: 'center' });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(
      datos.todasLasSecciones ? `${capitalizarTexto(datos.grado)} (todas las secciones)` : capitalizarTexto(datos.grado),
      xGrado,
      198,
      { width: anchoColumnaDatos, align: 'center' },
    );
    doc.text(String(datos.anioCiclo), xCiclo, 198, { width: anchoColumnaDatos, align: 'center' });
    doc.text(fechaGeneracionCliente, xFecha, 198, { width: anchoColumnaDatos, align: 'center' });

    let y = 228;

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, ALTO_ENCABEZADO).fill(COLOR_GRIS_CLARO);
      const yTexto = y + 6;
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      let x = MARGEN_IZQ;
      doc.text('Código', x + 6, yTexto, { width: ANCHO_CODIGO - 6, lineBreak: false });
      x += ANCHO_CODIGO;
      doc.text('Nombre Completo', x + 6, yTexto, { width: ANCHO_NOMBRE - 6, lineBreak: false });
      x += ANCHO_NOMBRE;
      doc.text('CUI', x, yTexto, { width: ANCHO_CUI, align: 'center', lineBreak: false });
      x += ANCHO_CUI;
      doc.text('Fecha de Nacimiento', x, yTexto, { width: ANCHO_FECHA_NAC, align: 'center', lineBreak: false });
      x += ANCHO_FECHA_NAC;
      doc.text('Género', x, yTexto, { width: ANCHO_GENERO, align: 'center', lineBreak: false });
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
      doc.text('Esta sección no tiene alumnos inscritos', MARGEN_IZQ, y);
      y += 20;
    }

    datos.tablas.forEach((tabla, indiceTabla) => {
      if (indiceTabla > 0) {
        y += 14;
      }
      y = asegurarEspacio(doc, y, ALTO_ENCABEZADO + 18 + ALTO_FILA);
      dibujarSubtitulo(`SECCIÓN ${capitalizarTexto(tabla.seccion)}`);
      dibujarEncabezadoTabla();

      if (tabla.alumnos.length === 0) {
        doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
        doc.text('Esta sección no tiene alumnos inscritos', MARGEN_IZQ, y);
        y += 20;
        return;
      }

      doc.font('Helvetica');
      for (const alumno of tabla.alumnos) {
        if (y + ALTO_FILA > doc.page.height - doc.page.margins.bottom) {
          doc.addPage();
          y = doc.page.margins.top;
          dibujarEncabezadoTabla();
          doc.font('Helvetica');
        }
        doc.fontSize(9).fillColor(COLOR_TEXTO);
        let x = MARGEN_IZQ;
        doc.text(alumno.id_alumno, x + 6, y, { width: ANCHO_CODIGO - 6 });
        x += ANCHO_CODIGO;
        doc.text(capitalizarTexto(alumno.nombreCompleto), x + 6, y, { width: ANCHO_NOMBRE - 6 });
        x += ANCHO_NOMBRE;
        doc.text(alumno.cui ?? '—', x, y, { width: ANCHO_CUI, align: 'center' });
        x += ANCHO_CUI;
        doc.text(alumno.fechaNacimiento ? formatearFecha(alumno.fechaNacimiento) : '—', x, y, {
          width: ANCHO_FECHA_NAC,
          align: 'center',
        });
        x += ANCHO_FECHA_NAC;
        doc.text(textoGenero(alumno.genero), x, y, { width: ANCHO_GENERO, align: 'center' });

        y += ALTO_FILA;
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

    const nombreArchivo = `alumnos-inscritos-${sanearParaNombreArchivo(datos.grado.replace(/\s+/g, '-'))}.pdf`;

    return { doc, nombreArchivo };
  }
}
