import PDFDocument from 'pdfkit';
import fs from 'fs';
import { HorarioServiceInterface } from '../../../../interfaces/horario.service.interface';
import { CeldaHorarioReporte, FiltroReporteHorarios } from '../../../../interfaces/reportes/reportesAcademicos/reportesHorarios/horarios/datosReporteHorarios';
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

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
const ANCHO_HORA = 70;
const ANCHO_DIA = (ANCHO_CONTENIDO - ANCHO_HORA) / DIAS.length;
const ALTO_ENCABEZADO = 22;
const ALTO_FILA = 38;

export class HorariosReporte {
  constructor(private horarioService: HorarioServiceInterface) {}

  async generarReporte(
    filtro: FiltroReporteHorarios,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.horarioService.generarDatosReporteHorarios(filtro);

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
      .text('REPORTE DE HORARIOS', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(MARGEN_DER, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    const anchoColumnaDatos = ANCHO_CONTENIDO / 2;
    const xPrincipal = MARGEN_IZQ;
    const xFecha = MARGEN_IZQ + anchoColumnaDatos;

    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text(datos.tipo === 'grado' ? 'GRADO' : 'DOCENTE', xPrincipal, 180, {
      width: anchoColumnaDatos,
      align: 'center',
    });
    doc.text('FECHA DE GENERACIÓN', xFecha, 180, { width: anchoColumnaDatos, align: 'center' });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    const textoPrincipal =
      datos.tipo === 'grado'
        ? `${capitalizarTexto(datos.grado ?? '—')}${datos.tablas.length > 1 ? ' (todas las secciones)' : ''}`
        : capitalizarTexto(datos.docente ?? '—');
    doc.text(textoPrincipal, xPrincipal, 198, { width: anchoColumnaDatos, align: 'center' });
    doc.text(fechaGeneracionCliente, xFecha, 198, { width: anchoColumnaDatos, align: 'center' });

    let y = 228;

    function dibujarSubtitulo(tituloTabla: string) {
      doc
        .fontSize(11)
        .fillColor(COLOR_TEXTO)
        .font('Helvetica-Bold')
        .text(tituloTabla, MARGEN_IZQ, y, { width: ANCHO_CONTENIDO, align: 'left' });
      y += 18;
    }

    function dibujarCuadricula(celdas: CeldaHorarioReporte[]) {
      const filasVistas = new Map<string, { horaInicio: string; horaFin: string }>();
      for (const celda of celdas) {
        const clave = `${celda.horaInicio}-${celda.horaFin}`;
        if (!filasVistas.has(clave)) {
          filasVistas.set(clave, { horaInicio: celda.horaInicio, horaFin: celda.horaFin });
        }
      }
      const filas = Array.from(filasVistas.values()).sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

      if (filas.length === 0) {
        doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
        doc.text('No hay horario asignado', MARGEN_IZQ, y);
        y += 20;
        return;
      }

      const alturaTotal = ALTO_ENCABEZADO + filas.length * ALTO_FILA;
      y = asegurarEspacio(doc, y, alturaTotal);

      // Encabezado: HORA + un día por columna.
      doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, ALTO_ENCABEZADO).fill(COLOR_GRIS_CLARO);
      doc
        .strokeColor(COLOR_BORDE)
        .lineWidth(1)
        .rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, ALTO_ENCABEZADO)
        .stroke();
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      doc.text('HORA', MARGEN_IZQ, y + 7, { width: ANCHO_HORA, align: 'center', lineBreak: false });
      DIAS.forEach((dia, indice) => {
        const x = MARGEN_IZQ + ANCHO_HORA + ANCHO_DIA * indice;
        doc.text(dia.toUpperCase(), x, y + 7, { width: ANCHO_DIA, align: 'center', lineBreak: false });
      });
      y += ALTO_ENCABEZADO;

      // Filas: una franja horaria por fila, una celda por día.
      for (const fila of filas) {
        doc
          .strokeColor(COLOR_BORDE)
          .lineWidth(0.5)
          .rect(MARGEN_IZQ, y, ANCHO_HORA, ALTO_FILA)
          .stroke();
        doc.fontSize(7.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
        doc.text(`${fila.horaInicio}\n${fila.horaFin}`, MARGEN_IZQ + 2, y + 5, {
          width: ANCHO_HORA - 4,
          align: 'center',
        });

        DIAS.forEach((dia, indice) => {
          const x = MARGEN_IZQ + ANCHO_HORA + ANCHO_DIA * indice;
          doc.strokeColor(COLOR_BORDE).lineWidth(0.5).rect(x, y, ANCHO_DIA, ALTO_FILA).stroke();

          const celda = celdas.find(
            (c) => c.dia === dia && c.horaInicio === fila.horaInicio && c.horaFin === fila.horaFin,
          );
          if (celda) {
            doc
              .fontSize(7.5)
              .font('Helvetica-Bold')
              .fillColor(COLOR_TEXTO)
              .text(capitalizarTexto(celda.materia), x + 3, y + 4, { width: ANCHO_DIA - 6, align: 'center' });
            // celda.detalle ya viene formateado desde el service (nombre de catedrático
            // tal cual, o "Grado \"Sección\"" con la sección en mayúscula); no se le
            // vuelve a aplicar capitalizarTexto aquí porque partiría mal el texto entre
            // comillas. Vacío cuando el catedrático es el docente titular de la tabla.
            if (celda.detalle) {
              doc
                .fontSize(7)
                .font('Helvetica')
                .fillColor(COLOR_GRIS)
                .text(celda.detalle, x + 3, y + 19, { width: ANCHO_DIA - 6, align: 'center' });
            }
          }
        });

        y += ALTO_FILA;
      }
      y += 14;
    }

    if (datos.tablas.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('No hay horario asignado', MARGEN_IZQ, y);
      y += 20;
    }

    datos.tablas.forEach((tabla) => {
      y = asegurarEspacio(doc, y, ALTO_ENCABEZADO + ALTO_FILA + 18);
      if (tabla.titulo) {
        const subtitulo = tabla.docenteTitular
          ? `${tabla.titulo}  —  Docente Titular: ${capitalizarTexto(tabla.docenteTitular)}`
          : tabla.titulo;
        dibujarSubtitulo(subtitulo);
      }
      dibujarCuadricula(tabla.celdas);
    });

    // ===== FOOTER =====
    y = asegurarEspacio(doc, y, 40);
    y += 6;
    doc
      .fontSize(9)
      .fillColor(COLOR_GRIS)
      .font('Helvetica')
      .text('Documento generado automáticamente por el sistema.', MARGEN_IZQ, y, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    const sanearParteNombre = (valor: string) => sanearParaNombreArchivo(valor.trim().replace(/\s+/g, '-'));

    const nombreArchivo =
      datos.tipo === 'grado'
        ? `horario-${sanearParteNombre(datos.grado ?? 'grado')}${
            datos.nivel ? `-${sanearParteNombre(datos.nivel)}` : ''
          }${datos.tablas.length > 1 ? '-todas-secciones' : ''}.pdf`
        : `horario-docente-${sanearParteNombre(datos.docente ?? 'docente')}.pdf`;

    return { doc, nombreArchivo };
  }
}
