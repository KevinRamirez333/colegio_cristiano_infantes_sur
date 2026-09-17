import PDFDocument from 'pdfkit';
import fs from 'fs';
import { CalificacionServiceInterface, UsuarioActual } from '../../../../interfaces/calificacion.service.interface';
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

const ANCHO_ALUMNO = 130;
const ANCHO_PROMEDIO = 65;

export class CalificacionesGradoReporte {
  constructor(private calificacionService: CalificacionServiceInterface) {}

  async generarReporte(
    idGrado: number,
    idSeccion: number,
    bimestre: number | null,
    usuarioActual: UsuarioActual,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.calificacionService.generarDatosReporteCalificacionesGrado(
      idGrado,
      idSeccion,
      bimestre,
      usuarioActual,
    );

    // Orientación horizontal: a diferencia de los reportes financieros (siempre 3-4
    // columnas fijas), acá cada materia del grado es una columna y pueden ser 10 o más,
    // así que el ancho vertical de carta (452pt de contenido) no alcanza.
    const doc = new PDFDocument({ margin: MARGEN_IZQ, size: 'LETTER', layout: 'landscape' });
    registrarFuentesInstitucionales(doc);

    const margenDerecho = doc.page.width - MARGEN_IZQ;
    const anchoContenido = margenDerecho - MARGEN_IZQ;
    const anchoPagina = doc.page.width;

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
      .text('REPORTE DE CALIFICACIONES POR GRADO', MARGEN_IZQ, 136, {
        width: anchoContenido,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(margenDerecho, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    // Ya no hay una columna "Bimestre" acá: con "todos" salen varias tablas, una por
    // bimestre, así que ese dato se imprime como subtítulo de cada tabla en vez de en
    // este bloque superior (ver dibujarSubtitulo más abajo).
    const anchoColumnaDatos = anchoContenido / 3;
    const xGrado = MARGEN_IZQ;
    const xCiclo = MARGEN_IZQ + anchoColumnaDatos;
    const xFecha = MARGEN_IZQ + anchoColumnaDatos * 2;

    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('GRADO Y SECCIÓN', xGrado, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('CICLO', xCiclo, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', xFecha, 180, { width: anchoColumnaDatos, align: 'center' });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(`${capitalizarTexto(datos.grado)} "${datos.seccion}"`, xGrado, 198, {
      width: anchoColumnaDatos,
      align: 'center',
    });
    doc.text(String(datos.anioCiclo), xCiclo, 198, { width: anchoColumnaDatos, align: 'center' });
    doc.text(fechaGeneracionCliente, xFecha, 198, { width: anchoColumnaDatos, align: 'center' });

    let y = 228;

    // ===== TABLAS DE CALIFICACIONES (una por bimestre) =====
    const anchoMaterias = anchoContenido - ANCHO_ALUMNO - ANCHO_PROMEDIO;
    const anchoColumnaMateria = datos.materias.length > 0 ? anchoMaterias / datos.materias.length : anchoMaterias;
    const ALTO_ENCABEZADO = 38;
    const ALTO_FILA = 18;

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, anchoContenido, ALTO_ENCABEZADO).fill(COLOR_GRIS_CLARO);
      // Los 3 grupos de columnas (Alumno / materias / Promedio) arrancan en el MISMO y,
      // alineados arriba: antes "Alumno" y "Promedio" estaban centrados verticalmente
      // como si el texto ocupara 2 líneas, pero los nombres de materia sí envuelven a 2
      // líneas seguido, y esa diferencia de alineación es lo que se veía disparejo.
      const yTexto = y + 7;
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      doc.text('Alumno', MARGEN_IZQ + 6, yTexto, { width: ANCHO_ALUMNO - 6 });
      doc.fontSize(7.5);
      datos.materias.forEach((materia, indice) => {
        doc.text(
          capitalizarTexto(materia.materia),
          MARGEN_IZQ + ANCHO_ALUMNO + indice * anchoColumnaMateria + 2,
          yTexto,
          { width: anchoColumnaMateria - 4, align: 'center' },
        );
      });
      doc.fontSize(8.5);
      doc.text('Promedio', MARGEN_IZQ + ANCHO_ALUMNO + anchoMaterias, yTexto, {
        width: ANCHO_PROMEDIO,
        align: 'center',
      });
      y += ALTO_ENCABEZADO + 4;
    }

    function dibujarSubtitulo(tituloTabla: string) {
      doc
        .fontSize(11)
        .fillColor(COLOR_TEXTO)
        .font('Helvetica-Bold')
        .text(tituloTabla, MARGEN_IZQ, y, { width: anchoContenido, align: 'left' });
      y += 18;
    }

    function saltoDePaginaSiNecesario(alturaNecesaria: number) {
      if (y + alturaNecesaria > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
        y = doc.page.margins.top;
      }
    }

    if (datos.tablas.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Esta sección todavía no tiene notas registradas', MARGEN_IZQ, y);
      y += 20;
    }

    datos.tablas.forEach((tabla, indiceTabla) => {
      // Antes de cada tabla (salvo la primera, que ya tiene el bloque de datos encima)
      // se deja un espacio de separación si hay más de una (modo "todos").
      if (indiceTabla > 0) {
        y += 14;
      }
      saltoDePaginaSiNecesario(ALTO_ENCABEZADO + 18 + ALTO_FILA);
      dibujarSubtitulo(`BIMESTRE ${tabla.bimestre}`);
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
        doc.text(capitalizarTexto(alumno.alumno), MARGEN_IZQ + 6, y, { width: ANCHO_ALUMNO - 6 });
        datos.materias.forEach((materia, indice) => {
          const valor = alumno.valoresPorMateria[materia.id_materia];
          doc.text(
            valor !== null && valor !== undefined ? String(Math.round(valor)) : '—',
            MARGEN_IZQ + ANCHO_ALUMNO + indice * anchoColumnaMateria,
            y,
            { width: anchoColumnaMateria, align: 'center' },
          );
        });
        doc.font('Helvetica-Bold');
        doc.text(
          alumno.promedioGeneral !== null ? String(Math.round(alumno.promedioGeneral)) : '—',
          MARGEN_IZQ + ANCHO_ALUMNO + anchoMaterias,
          y,
          { width: ANCHO_PROMEDIO, align: 'center' },
        );
        doc.font('Helvetica');
        y += ALTO_FILA;
        doc
          .strokeColor(COLOR_BORDE)
          .lineWidth(0.5)
          .moveTo(MARGEN_IZQ, y - 4)
          .lineTo(margenDerecho, y - 4)
          .stroke();
      }
    });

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

    const nombreArchivo = `calificaciones-${sanearParaNombreArchivo(datos.grado.replace(/\s+/g, '-'))}-${sanearParaNombreArchivo(datos.seccion)}.pdf`;

    return { doc, nombreArchivo };
  }
}
