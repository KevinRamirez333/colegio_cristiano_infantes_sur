import PDFDocument from 'pdfkit';
import fs from 'fs';
import { EncargadoServiceInterface } from '../../../../interfaces/encargado.service.interface';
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

const ANCHO_ENCARGADO = 115;
const ANCHO_TELEFONO = 65;
const ANCHO_DIRECCION = 110;
const ANCHO_ALUMNOS = ANCHO_CONTENIDO - ANCHO_ENCARGADO - ANCHO_TELEFONO - ANCHO_DIRECCION;
const ALTO_ENCABEZADO = 20;
const ALTO_FILA_MIN = 18;
const PADDING_VERTICAL_FILA = 8;

export class EncargadosGradoReporte {
  constructor(private encargadoService: EncargadoServiceInterface) {}

  async generarReporte(
    idGrado: number,
    idGradoSeccion: number | null,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.encargadoService.generarDatosReporteEncargadosGrado(idGrado, idGradoSeccion);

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
      .text('REPORTE DE ENCARGADOS DE ALUMNOS', MARGEN_IZQ, 136, {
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

    function dibujarSubtitulo(tituloTabla: string) {
      doc
        .fontSize(11)
        .fillColor(COLOR_TEXTO)
        .font('Helvetica-Bold')
        .text(tituloTabla, MARGEN_IZQ, y, { width: ANCHO_CONTENIDO, align: 'left' });
      y += 18;
    }

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, ALTO_ENCABEZADO).fill(COLOR_GRIS_CLARO);
      const yTexto = y + 6;
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      let x = MARGEN_IZQ;
      doc.text('Encargado', x + 6, yTexto, { width: ANCHO_ENCARGADO - 6, lineBreak: false });
      x += ANCHO_ENCARGADO;
      doc.text('Teléfono', x, yTexto, { width: ANCHO_TELEFONO, align: 'center', lineBreak: false });
      x += ANCHO_TELEFONO;
      doc.text('Dirección', x + 6, yTexto, { width: ANCHO_DIRECCION - 6, lineBreak: false });
      x += ANCHO_DIRECCION;
      doc.text('Alumnos a su Cargo', x + 6, yTexto, { width: ANCHO_ALUMNOS - 6, lineBreak: false });
      y += ALTO_ENCABEZADO + 4;
    }

    // Altura real de la fila: crece si "Dirección" o "Alumnos a su Cargo" necesitan más
    // de una línea (hermanos bajo el mismo encargado), no hay una fila fija como en el
    // resto de reportes.
    function alturaFila(textoDireccion: string, textoAlumnos: string): number {
      const alturaDireccion = doc.heightOfString(textoDireccion, { width: ANCHO_DIRECCION - 6 });
      const alturaAlumnos = doc.heightOfString(textoAlumnos, { width: ANCHO_ALUMNOS - 6 });
      return Math.max(ALTO_FILA_MIN, alturaDireccion, alturaAlumnos) + PADDING_VERTICAL_FILA;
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
      y = asegurarEspacio(doc, y, 18 + ALTO_ENCABEZADO + ALTO_FILA_MIN);
      dibujarSubtitulo(`SECCIÓN ${capitalizarTexto(tabla.seccion)}`);

      if (tabla.encargados.length === 0 && tabla.alumnosSinEncargado.length === 0) {
        doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
        doc.text('Esta sección no tiene alumnos inscritos', MARGEN_IZQ, y);
        y += 20;
        return;
      }

      if (tabla.encargados.length > 0) {
        dibujarEncabezadoTabla();
        doc.font('Helvetica').fontSize(9);

        for (const encargado of tabla.encargados) {
          const textoDireccion = encargado.direccion ?? '—';
          const textoAlumnos = encargado.alumnos.map((alumno) => capitalizarTexto(alumno)).join('; ');
          const altura = alturaFila(textoDireccion, textoAlumnos);

          if (y + altura > doc.page.height - doc.page.margins.bottom) {
            doc.addPage();
            y = doc.page.margins.top;
            dibujarEncabezadoTabla();
            doc.font('Helvetica').fontSize(9);
          }

          doc.fillColor(COLOR_TEXTO);
          let x = MARGEN_IZQ;
          doc.text(capitalizarTexto(encargado.nombreCompleto), x + 6, y, { width: ANCHO_ENCARGADO - 6 });
          x += ANCHO_ENCARGADO;
          doc.text(encargado.telefono ?? '—', x, y, { width: ANCHO_TELEFONO, align: 'center' });
          x += ANCHO_TELEFONO;
          doc.text(textoDireccion, x + 6, y, { width: ANCHO_DIRECCION - 6 });
          x += ANCHO_DIRECCION;
          doc.text(textoAlumnos, x + 6, y, { width: ANCHO_ALUMNOS - 6 });

          y += altura;
          doc
            .strokeColor(COLOR_BORDE)
            .lineWidth(0.5)
            .moveTo(MARGEN_IZQ, y - 4)
            .lineTo(MARGEN_DER, y - 4)
            .stroke();
        }
      }

      if (tabla.alumnosSinEncargado.length > 0) {
        y = asegurarEspacio(doc, y, 24);
        y += 8;
        doc.fontSize(9).font('Helvetica-Bold').fillColor(COLOR_GRIS);
        doc.text('Alumnos sin encargado registrado:', MARGEN_IZQ, y, { width: ANCHO_CONTENIDO });
        y += 14;

        const textoSinEncargado = tabla.alumnosSinEncargado.map((alumno) => capitalizarTexto(alumno)).join('; ');
        doc.font('Helvetica').fontSize(9).fillColor(COLOR_TEXTO);
        const alturaSinEncargado = doc.heightOfString(textoSinEncargado, { width: ANCHO_CONTENIDO - 6 });
        y = asegurarEspacio(doc, y, alturaSinEncargado + 10);
        doc.text(textoSinEncargado, MARGEN_IZQ + 6, y, { width: ANCHO_CONTENIDO - 6 });
        y += alturaSinEncargado + 10;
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

    const nombreArchivo = `encargados-${sanearParaNombreArchivo(datos.grado.replace(/\s+/g, '-'))}.pdf`;

    return { doc, nombreArchivo };
  }
}
