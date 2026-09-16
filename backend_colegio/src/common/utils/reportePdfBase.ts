import fs from 'fs';
import path from 'path';

// Encabezado institucional, colores, márgenes y helpers de maquetado compartidos por
// todos los reportes financieros en PDF (inscripciones, libros, uniformes, etc.) para
// no repetir la misma configuración en cada reporte.
export const NOMBRE_COLEGIO_LINEA1 = 'COLEGIO CRISTIANO';
export const NOMBRE_COLEGIO_LINEA2 = '“INFANTES DEL SUR”';
export const DIRECCION_COLEGIO = 'COLONIA LAS GOLONDRINAS, ESCUINTLA';

export const COLOR_TEXTO = '#000000';
export const COLOR_GRIS = '#595959';
export const COLOR_GRIS_CLARO = '#F0F0F0';
export const COLOR_BORDE = '#D0D0D0';

// La propuesta está construida sobre hoja carta, con un bloque de contenido de 452 pt.
export const MARGEN_IZQ = 80;
export const MARGEN_DER = 532;
export const ANCHO_CONTENIDO = MARGEN_DER - MARGEN_IZQ;

export const FUENTE_ARIAL_NEGRITA = 'Arial-Bold';
export const FUENTE_TIMES_NEGRITA = 'TimesNewRoman-Bold';

function resolverRutaFuente(nombreArchivo: string): string | undefined {
  const candidatos = [
    path.join(process.env.WINDIR ?? 'C:\\Windows', 'Fonts', nombreArchivo),
    path.join('C:\\Windows', 'Fonts', nombreArchivo),
  ];
  return candidatos.find((ruta) => fs.existsSync(ruta));
}

export function registrarFuentesInstitucionales(doc: PDFKit.PDFDocument): void {
  // Se conserva un respaldo de fuentes nativas para entornos sin las fuentes de Windows.
  const rutaArial = resolverRutaFuente('arialbd.ttf');
  const rutaTimes = resolverRutaFuente('timesbd.ttf');

  doc.registerFont(FUENTE_ARIAL_NEGRITA, rutaArial ?? 'Helvetica-Bold');
  doc.registerFont(FUENTE_TIMES_NEGRITA, rutaTimes ?? 'Times-Bold');
}

export function resolverRutaLogo(): string {
  const rutaPorDefecto = path.join(__dirname, '../../assets/logo_colegio.jpeg');
  const candidatos = [
    rutaPorDefecto,
    path.join(process.cwd(), 'src/assets/logo_colegio.jpeg'),
    path.join(process.cwd(), 'dist/assets/logo_colegio.jpeg'),
  ];
  return candidatos.find((ruta) => fs.existsSync(ruta)) ?? rutaPorDefecto;
}

export function asegurarEspacio(doc: PDFKit.PDFDocument, y: number, alturaNecesaria = 40): number {
  if (y + alturaNecesaria > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
    return doc.page.margins.top;
  }
  return y;
}

export function sanearParaNombreArchivo(valor: string): string {
  return valor.replace(/[^A-Za-z0-9_-]/g, '');
}
