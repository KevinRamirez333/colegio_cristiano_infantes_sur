import PDFDocument from 'pdfkit';
import fs from 'fs';
import { PaqueteServiceInterface } from '../../../../interfaces/paquete.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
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
} from '../../../../../common/utils/reportePdfBase';

const ANCHO_LIBRO = 250;
const ANCHO_PRECIO = 100;
const ANCHO_ESTADO = ANCHO_CONTENIDO - ANCHO_LIBRO - ANCHO_PRECIO;
const ALTO_ENCABEZADO = 20;
const ALTO_FILA = 18;

export class CatalogoPaquetesReporte {
  constructor(private paqueteService: PaqueteServiceInterface) {}

  // Listado completo de paquetes (activos e inactivos) con el contenido de libros de
  // cada uno: no lleva filtros de fecha ni de otro tipo.
  async generarReporte(fechaGeneracionCliente: string): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.paqueteService.generarDatosReporteCatalogoPaquetes();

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
      .text('REPORTE DE CATÁLOGO DE PAQUETES DE LIBROS', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(MARGEN_DER, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('FECHA DE GENERACIÓN', MARGEN_IZQ, 180, { width: ANCHO_CONTENIDO, align: 'center' });
    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(fechaGeneracionCliente, MARGEN_IZQ, 196, { width: ANCHO_CONTENIDO, align: 'center' });

    let y = 226;

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, ALTO_ENCABEZADO).fill(COLOR_GRIS_CLARO);
      const yTexto = y + 6;
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      let x = MARGEN_IZQ;
      doc.text('Libro', x + 6, yTexto, { width: ANCHO_LIBRO - 6, lineBreak: false });
      x += ANCHO_LIBRO;
      doc.text('Precio', x, yTexto, { width: ANCHO_PRECIO, align: 'right', lineBreak: false });
      x += ANCHO_PRECIO;
      doc.text('Estado', x, yTexto, { width: ANCHO_ESTADO, align: 'center', lineBreak: false });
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
      doc.text('No hay paquetes registrados', MARGEN_IZQ, y);
      y += 20;
    }

    datos.tablas.forEach((tabla, indiceTabla) => {
      if (indiceTabla > 0) {
        y += 14;
      }
      y = asegurarEspacio(doc, y, ALTO_ENCABEZADO + 18 + ALTO_FILA);
      const estadoPaquete = tabla.estadoPaquete === 'activo' ? 'ACTIVO' : 'INACTIVO';
      dibujarSubtitulo(`${capitalizarTexto(tabla.paquete)} — ${capitalizarTexto(tabla.grado)} (${estadoPaquete})`);
      dibujarEncabezadoTabla();

      if (tabla.libros.length === 0) {
        doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
        doc.text('Este paquete no tiene libros vinculados', MARGEN_IZQ, y);
        y += 20;
        return;
      }

      doc.font('Helvetica');
      let totalPaquete = 0;
      tabla.libros.forEach((libro) => {
        if (y + ALTO_FILA > doc.page.height - doc.page.margins.bottom) {
          doc.addPage();
          y = doc.page.margins.top;
          dibujarEncabezadoTabla();
          doc.font('Helvetica');
        }
        if (libro.estado === 'activo') {
          totalPaquete += libro.monto;
        }
        doc.fontSize(9.5).fillColor(COLOR_TEXTO);
        let x = MARGEN_IZQ;
        doc.text(capitalizarTexto(libro.nombre), x + 6, y, { width: ANCHO_LIBRO - 6 });
        x += ANCHO_LIBRO;
        doc.text(`Q${formatearMoneda(libro.monto)}`, x, y, { width: ANCHO_PRECIO, align: 'right' });
        x += ANCHO_PRECIO;
        doc.text(libro.estado === 'activo' ? 'ACTIVO' : 'INACTIVO', x, y, { width: ANCHO_ESTADO, align: 'center' });

        y += ALTO_FILA;
        doc
          .strokeColor(COLOR_BORDE)
          .lineWidth(0.5)
          .moveTo(MARGEN_IZQ, y - 4)
          .lineTo(MARGEN_DER, y - 4)
          .stroke();
      });

      y = asegurarEspacio(doc, y, 20);
      doc.fontSize(9.5).font('Helvetica-Bold').fillColor(COLOR_TEXTO);
      doc.text('Total del paquete (libros activos)', MARGEN_IZQ + 6, y, { width: ANCHO_LIBRO - 6 });
      doc.text(`Q${formatearMoneda(totalPaquete)}`, MARGEN_IZQ + ANCHO_LIBRO, y, {
        width: ANCHO_PRECIO,
        align: 'right',
      });
      y += 20;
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

    return { doc, nombreArchivo: 'reporte-catalogo-paquetes.pdf' };
  }
}
