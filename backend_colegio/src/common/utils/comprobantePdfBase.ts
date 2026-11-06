import fs from 'fs';
import PDFDocument from 'pdfkit';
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
} from './reportePdfBase';

// Maquetado común de los comprobantes de pago en PDF (un solo pago, no un reporte por rango):
// encabezado institucional, bloque de datos de la cabecera, tabla del detalle y total.
// Cada comprobante (inscripción, mensualidad, libros, uniformes, actividades) solo arma
// estos datos y llama a construirComprobantePdf, para no repetir el dibujo en cada uno.

export interface CampoCabeceraComprobante {
  etiqueta: string;
  valor: string;
  // 'izquierda': etiqueta y valor pegados al inicio de su columna.
  // 'bajoEtiqueta': etiqueta a la izquierda y el valor centrado justo debajo de ella.
  // 'centro': etiqueta y valor centrados en su columna.
  // Sin definir, la fila usa el comportamiento anterior (campos centrados en su columna si
  // hay varios, o a la izquierda si es uno solo).
  alinear?: 'izquierda' | 'bajoEtiqueta' | 'centro';
}

// Cabecera común de los 5 comprobantes: Encargado solo en la primera fila y, debajo,
// No. de comprobante / Fecha / Ciclo escolar con la alineación acordada (el No. de
// comprobante queda alineado con Encargado).
export function cabeceraEstandarComprobante(datos: {
  encargado: string;
  numeroComprobante: string;
  fecha: string;
  cicloAnio: string;
}): CampoCabeceraComprobante[][] {
  return [
    [{ etiqueta: 'Encargado', valor: datos.encargado, alinear: 'izquierda' }],
    [
      { etiqueta: 'No. de comprobante', valor: datos.numeroComprobante, alinear: 'bajoEtiqueta' },
      { etiqueta: 'Fecha', valor: datos.fecha, alinear: 'centro' },
      { etiqueta: 'Ciclo escolar', valor: datos.cicloAnio, alinear: 'bajoEtiqueta' },
    ],
  ];
}

export interface ColumnaComprobante {
  titulo: string;
  ancho: number;
  alinear?: 'left' | 'right';
}

export interface DatosComprobantePdf {
  titulo: string;
  // Cada fila de la cabecera reparte su ancho en partes iguales entre sus campos.
  cabecera: CampoCabeceraComprobante[][];
  // La suma de los anchos debe ser ANCHO_CONTENIDO.
  columnas: ColumnaComprobante[];
  filas: string[][];
  total: string;
  fechaGeneracion: string;
}

const TAMANO_FUENTE_TABLA = 8.5;
const RELLENO_CELDA = 4;

function dibujarEncabezadoInstitucional(doc: PDFKit.PDFDocument): void {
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
}

function dibujarTitulo(doc: PDFKit.PDFDocument, titulo: string): void {
  doc
    .fontSize(17)
    .fillColor(COLOR_TEXTO)
    .font('Helvetica-Bold')
    .text(titulo, MARGEN_IZQ, 136, { width: ANCHO_CONTENIDO, align: 'center' });

  doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(MARGEN_DER, 168).stroke();
}

function dibujarCabecera(doc: PDFKit.PDFDocument, filas: CampoCabeceraComprobante[][], yInicial: number): number {
  let y = yInicial;
  for (const fila of filas) {
    const anchoCampo = ANCHO_CONTENIDO / fila.length;
    // Con varios campos en la fila se centran en su columna; un campo solo (ej. Encargado) va a la izquierda.
    const alinear = fila.length > 1 ? 'center' : 'left';
    let altoFila = 0;
    fila.forEach((campo, i) => {
      const alineacionCampo = campo.alinear === 'centro' ? 'center' : campo.alinear ? 'left' : alinear;
      const x = MARGEN_IZQ + anchoCampo * i;
      const etiqueta = campo.etiqueta.toUpperCase();
      doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
      const anchoEtiqueta = doc.widthOfString(etiqueta);
      doc.text(etiqueta, x, y, { width: anchoCampo, align: alineacionCampo });
      doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
      const yValor = y + 14;
      if (campo.alinear === 'bajoEtiqueta') {
        // El valor se centra respecto al ancho de su etiqueta; si es más ancho que ella,
        // se deja crecer hacia la derecha (queda alineado a la izquierda).
        const anchoValor = Math.max(anchoEtiqueta, Math.ceil(doc.widthOfString(campo.valor)) + 2);
        doc.text(campo.valor, x, yValor, { width: anchoValor, align: 'center' });
        altoFila = Math.max(altoFila, 14 + doc.heightOfString(campo.valor, { width: anchoValor }));
      } else {
        doc.text(campo.valor, x, yValor, { width: anchoCampo, align: alineacionCampo });
        altoFila = Math.max(altoFila, 14 + doc.heightOfString(campo.valor, { width: anchoCampo }));
      }
    });
    y += altoFila + 12;
  }
  return y;
}

function dibujarEncabezadoTabla(doc: PDFKit.PDFDocument, columnas: ColumnaComprobante[], y: number): number {
  doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
  doc.fontSize(7.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
  let x = MARGEN_IZQ;
  for (const columna of columnas) {
    doc.text(columna.titulo, x + RELLENO_CELDA, y + 6, {
      width: columna.ancho - RELLENO_CELDA * 2,
      align: columna.alinear ?? 'left',
    });
    x += columna.ancho;
  }
  return y + 26;
}

export function construirComprobantePdf(datos: DatosComprobantePdf): PDFKit.PDFDocument {
  const doc = new PDFDocument({ margin: MARGEN_IZQ, size: 'LETTER' });
  registrarFuentesInstitucionales(doc);

  dibujarEncabezadoInstitucional(doc);
  dibujarTitulo(doc, datos.titulo);

  let y = dibujarCabecera(doc, datos.cabecera, 188);
  y += 8;

  y = dibujarEncabezadoTabla(doc, datos.columnas, y);

  for (const fila of datos.filas) {
    doc.fontSize(TAMANO_FUENTE_TABLA).font('Helvetica');
    const altoFila = Math.max(
      ...fila.map((celda, i) =>
        doc.heightOfString(celda, { width: (datos.columnas[i]?.ancho ?? 0) - RELLENO_CELDA * 2 }),
      ),
    );
    const yAntes = y;
    y = asegurarEspacio(doc, y, altoFila + 10);
    if (y !== yAntes) {
      y = dibujarEncabezadoTabla(doc, datos.columnas, y);
    }

    doc.fontSize(TAMANO_FUENTE_TABLA).fillColor(COLOR_TEXTO).font('Helvetica');
    let x = MARGEN_IZQ;
    fila.forEach((celda, i) => {
      const columna = datos.columnas[i];
      if (!columna) return;
      doc.text(celda, x + RELLENO_CELDA, y, {
        width: columna.ancho - RELLENO_CELDA * 2,
        align: columna.alinear ?? 'left',
      });
      x += columna.ancho;
    });
    y += altoFila + 8;
  }

  // ===== TOTAL =====
  y = asegurarEspacio(doc, y, 50);
  doc.strokeColor(COLOR_BORDE).lineWidth(1).moveTo(MARGEN_IZQ, y).lineTo(MARGEN_DER, y).stroke();
  y += 8;
  const anchoUltimaColumna = datos.columnas[datos.columnas.length - 1]?.ancho ?? 0;
  const xUltima = MARGEN_DER - anchoUltimaColumna;
  doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
  doc.text('Total', MARGEN_IZQ + RELLENO_CELDA, y, { width: xUltima - MARGEN_IZQ - RELLENO_CELDA });
  doc.text(datos.total, xUltima + RELLENO_CELDA, y, {
    width: anchoUltimaColumna - RELLENO_CELDA * 2,
    align: 'right',
  });
  y += 36;

  // ===== PIE =====
  y = asegurarEspacio(doc, y, 40);
  doc
    .fontSize(9)
    .fillColor(COLOR_GRIS)
    .font('Helvetica')
    .text(`Documento generado automáticamente por el sistema el ${datos.fechaGeneracion}`, MARGEN_IZQ, y, {
      width: ANCHO_CONTENIDO,
      align: 'center',
    });

  return doc;
}
