import PDFDocument from 'pdfkit';
import fs from 'fs';
import { CalificacionServiceInterface } from '../../../../interfaces/calificacion.service.interface';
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

const ANCHO_MATERIA = 150;
const ANCHO_PROMEDIO = 70;

export class BoletaAlumnoReporte {
  constructor(private calificacionService: CalificacionServiceInterface) {}

  async generarReporte(
    idInscripcion: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.calificacionService.generarDatosReporteBoletaAlumno(idInscripcion);

    // Pivotea las filas planas (materia, bimestre, nota) en una fila por materia con un
    // mapa de notas por bimestre y su promedio, mismo cálculo que BoletaAlumno.vue en el
    // frontend (el promedio solo cuenta los bimestres que ya tienen nota registrada).
    const materiasMap = new Map<number, { materia: string; notas: Map<number, number> }>();
    for (const fila of datos.filas) {
      if (!materiasMap.has(fila.id_materia)) {
        materiasMap.set(fila.id_materia, { materia: fila.materia, notas: new Map() });
      }
      if (fila.nota !== null) {
        materiasMap.get(fila.id_materia)!.notas.set(fila.bimestre, fila.nota);
      }
    }

    // Solo se muestran las columnas de bimestre que ya tienen al menos una nota
    // registrada en alguna materia: si el grado apenas lleva el primer bimestre, la
    // boleta no arrastra 4 columnas vacías. Si el alumno no tiene ninguna nota todavía,
    // se deja una sola columna (Bimestre 1) para no dejar la tabla sin columnas.
    const bimestresConDatos = new Set<number>();
    for (const materia of materiasMap.values()) {
      for (const bimestre of materia.notas.keys()) {
        bimestresConDatos.add(bimestre);
      }
    }
    const bimestresAMostrar =
      bimestresConDatos.size > 0 ? Array.from(bimestresConDatos).sort((a, b) => a - b) : [1];

    const filas = Array.from(materiasMap.values()).map((materia) => {
      const notasRegistradas = Array.from(materia.notas.values());
      const promedio =
        notasRegistradas.length > 0
          ? Math.round((notasRegistradas.reduce((suma, nota) => suma + nota, 0) / notasRegistradas.length) * 100) /
            100
          : null;
      return { materia: materia.materia, notas: materia.notas, promedio };
    });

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
      .text('BOLETA DE CALIFICACIONES', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(MARGEN_DER, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    // Mismo reparto en 3 columnas iguales que usa el "RESUMEN GENERAL" de los reportes
    // financieros (ver ingresoVentaUniforme.reporte.ts), todo centrado dentro de su columna.
    const anchoColumnaDatos = ANCHO_CONTENIDO / 3;
    const xAlumno = MARGEN_IZQ;
    const xGrado = MARGEN_IZQ + anchoColumnaDatos;
    const xCiclo = MARGEN_IZQ + anchoColumnaDatos * 2;

    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('ALUMNO', xAlumno, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('GRADO Y SECCIÓN', xGrado, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('CICLO', xCiclo, 180, { width: anchoColumnaDatos, align: 'center' });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(capitalizarTexto(datos.alumno), xAlumno, 198, { width: anchoColumnaDatos, align: 'center' });
    doc.text(`${capitalizarTexto(datos.grado)} "${datos.seccion}"`, xGrado, 198, {
      width: anchoColumnaDatos,
      align: 'center',
    });
    doc.text(String(datos.anioCiclo), xCiclo, 198, { width: anchoColumnaDatos, align: 'center' });

    // Debajo de "Alumno" (misma columna), no del ancho completo.
    doc
      .fontSize(8)
      .fillColor(COLOR_GRIS)
      .font('Helvetica-Bold')
      .text('FECHA DE GENERACIÓN', xAlumno, 222, { width: anchoColumnaDatos, align: 'center' });
    doc
      .fontSize(10)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica')
      .text(fechaGeneracionCliente, xAlumno, 236, { width: anchoColumnaDatos, align: 'center' });

    let y = 266;

    // ===== TABLA DE NOTAS =====
    const anchoBimestres = ANCHO_CONTENIDO - ANCHO_MATERIA - ANCHO_PROMEDIO;
    const anchoColumnaBimestre = anchoBimestres / bimestresAMostrar.length;

    function dibujarEncabezado() {
      doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 22).fill(COLOR_GRIS_CLARO);
      doc.fontSize(9).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      doc.text('Asignatura', MARGEN_IZQ + 8, y + 6, { width: ANCHO_MATERIA - 8, lineBreak: false });
      // Etiqueta corta ("Bim. N", no "Bimestre N"): con hasta 5 columnas, el nombre
      // completo no cabe en una sola línea y el salto de línea automático hacía que las
      // columnas se vieran amontonadas/encimadas. lineBreak: false además evita que un
      // texto más largo de lo esperado se desborde sobre la columna vecina.
      doc.fontSize(8);
      bimestresAMostrar.forEach((bimestre, indice) => {
        doc.text(`Bim. ${bimestre}`, MARGEN_IZQ + ANCHO_MATERIA + indice * anchoColumnaBimestre, y + 7, {
          width: anchoColumnaBimestre,
          align: 'center',
          lineBreak: false,
        });
      });
      doc.fontSize(9);
      doc.text('Promedio', MARGEN_IZQ + ANCHO_MATERIA + anchoBimestres, y + 6, {
        width: ANCHO_PROMEDIO,
        align: 'center',
        lineBreak: false,
      });
      y += 26;
    }

    dibujarEncabezado();

    if (filas.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Este alumno no tiene materias asignadas', MARGEN_IZQ, y);
      y += 20;
    } else {
      doc.font('Helvetica');
      for (const fila of filas) {
        if (y + 20 > doc.page.height - doc.page.margins.bottom) {
          doc.addPage();
          y = doc.page.margins.top;
          dibujarEncabezado();
          doc.font('Helvetica');
        }
        doc.fontSize(9.5).fillColor(COLOR_TEXTO);
        doc.text(capitalizarTexto(fila.materia), MARGEN_IZQ + 8, y, { width: ANCHO_MATERIA - 8 });
        bimestresAMostrar.forEach((bimestre, indice) => {
          const nota = fila.notas.get(bimestre);
          doc.text(nota !== undefined ? String(nota) : '—', MARGEN_IZQ + ANCHO_MATERIA + indice * anchoColumnaBimestre, y, {
            width: anchoColumnaBimestre,
            align: 'center',
          });
        });
        doc.font('Helvetica-Bold');
        doc.text(fila.promedio !== null ? String(Math.round(fila.promedio)) : '—', MARGEN_IZQ + ANCHO_MATERIA + anchoBimestres, y, {
          width: ANCHO_PROMEDIO,
          align: 'center',
        });
        doc.font('Helvetica');
        y += 20;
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

    const nombreArchivo = `boleta-${sanearParaNombreArchivo(datos.alumno.replace(/\s+/g, '-'))}.pdf`;

    return { doc, nombreArchivo };
  }
}
