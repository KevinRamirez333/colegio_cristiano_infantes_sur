import PDFDocument from 'pdfkit';
import fs from 'fs';
import { LibroServiceInterface } from '../../../../interfaces/libro.service.interface';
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

const ANCHO_NOMBRE = 115;
const ANCHO_EDITORIAL = 95;
const ANCHO_DESCRIPCION = 110;
const ANCHO_PRECIO = 60;
const ANCHO_EXISTENCIAS = 55;
const ANCHO_ESTADO =
  ANCHO_CONTENIDO - ANCHO_NOMBRE - ANCHO_EDITORIAL - ANCHO_DESCRIPCION - ANCHO_PRECIO - ANCHO_EXISTENCIAS;

export class InventarioLibrosReporte {
  constructor(private libroService: LibroServiceInterface) {}

  // Listado completo (activos e inactivos): no lleva filtros de fecha ni de otro tipo,
  // es el mismo listado que consulta Gestión de Libros.
  async generarReporte(fechaGeneracionCliente: string): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const libros = await this.libroService.obtenerLibros();

    const totalExistencias = libros.reduce((acc, libro) => acc + Number(libro.existencias), 0);
    const valorTotalInventario = libros.reduce(
      (acc, libro) => acc + Number(libro.monto) * Number(libro.existencias),
      0,
    );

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
      .text('REPORTE DE INVENTARIO DE LIBROS', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(MARGEN_DER, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('FECHA DE GENERACIÓN', MARGEN_IZQ, 180, { width: ANCHO_CONTENIDO, align: 'center' });
    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(fechaGeneracionCliente, MARGEN_IZQ, 196, { width: ANCHO_CONTENIDO, align: 'center' });

    // ===== RESUMEN GENERAL =====
    let y = 226;
    const anchoColumna = ANCHO_CONTENIDO / 3;
    const alturaEncabezadoBox = 22;
    const alturaValorBox = 30;

    doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, alturaEncabezadoBox).fill(COLOR_GRIS_CLARO);
    doc
      .rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, alturaEncabezadoBox + alturaValorBox)
      .strokeColor(COLOR_BORDE)
      .lineWidth(1)
      .stroke();
    for (let i = 1; i < 3; i++) {
      doc
        .strokeColor(COLOR_BORDE)
        .moveTo(MARGEN_IZQ + anchoColumna * i, y)
        .lineTo(MARGEN_IZQ + anchoColumna * i, y + alturaEncabezadoBox + alturaValorBox)
        .stroke();
    }

    const etiquetasResumen = ['LIBROS REGISTRADOS', 'TOTAL EN EXISTENCIAS', 'VALOR TOTAL DEL INVENTARIO'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumna * i, y + 7, { width: anchoColumna, align: 'center' });
    });

    const valoresResumen = [String(libros.length), String(totalExistencias), `Q${formatearMoneda(valorTotalInventario)}`];
    doc.fontSize(15).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    valoresResumen.forEach((valor, i) => {
      doc.text(valor, MARGEN_IZQ + anchoColumna * i, y + alturaEncabezadoBox + 8, {
        width: anchoColumna,
        align: 'center',
      });
    });

    y += alturaEncabezadoBox + alturaValorBox + 24;

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      let x = MARGEN_IZQ;
      doc.text('Nombre', x + 6, y + 6, { width: ANCHO_NOMBRE - 6, lineBreak: false });
      x += ANCHO_NOMBRE;
      doc.text('Editorial', x, y + 6, { width: ANCHO_EDITORIAL, lineBreak: false });
      x += ANCHO_EDITORIAL;
      doc.text('Descripción', x, y + 6, { width: ANCHO_DESCRIPCION, lineBreak: false });
      x += ANCHO_DESCRIPCION;
      doc.text('Precio', x, y + 6, { width: ANCHO_PRECIO, align: 'right', lineBreak: false });
      x += ANCHO_PRECIO;
      doc.text('Existencias', x, y + 6, { width: ANCHO_EXISTENCIAS, align: 'center', lineBreak: false });
      x += ANCHO_EXISTENCIAS;
      doc.text('Estado', x, y + 6, { width: ANCHO_ESTADO, align: 'center', lineBreak: false });
      y += 28;
    }

    dibujarEncabezadoTabla();

    if (libros.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('No hay libros registrados', MARGEN_IZQ, y);
      y += 20;
    }

    doc.font('Helvetica');
    for (const libro of libros) {
      if (y + 18 > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
        y = doc.page.margins.top;
        dibujarEncabezadoTabla();
        doc.font('Helvetica');
      }
      doc.fontSize(9.5).fillColor(COLOR_TEXTO);
      let x = MARGEN_IZQ;
      doc.text(capitalizarTexto(libro.nombre), x + 6, y, { width: ANCHO_NOMBRE - 6 });
      x += ANCHO_NOMBRE;
      doc.text(libro.editorial ? capitalizarTexto(libro.editorial) : '—', x, y, { width: ANCHO_EDITORIAL - 4 });
      x += ANCHO_EDITORIAL;
      doc.text(libro.descripcion ? capitalizarTexto(libro.descripcion) : '—', x, y, { width: ANCHO_DESCRIPCION });
      x += ANCHO_DESCRIPCION;
      doc.text(`Q${formatearMoneda(libro.monto)}`, x, y, { width: ANCHO_PRECIO, align: 'right' });
      x += ANCHO_PRECIO;
      doc.text(String(libro.existencias), x, y, { width: ANCHO_EXISTENCIAS, align: 'center' });
      x += ANCHO_EXISTENCIAS;
      doc.text(libro.estado === 'activo' ? 'ACTIVO' : 'INACTIVO', x, y, { width: ANCHO_ESTADO, align: 'center' });

      y += 18;
      doc
        .strokeColor(COLOR_BORDE)
        .lineWidth(0.5)
        .moveTo(MARGEN_IZQ, y - 4)
        .lineTo(MARGEN_DER, y - 4)
        .stroke();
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

    return { doc, nombreArchivo: 'reporte-inventario-libros.pdf' };
  }
}
