import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { PagoInscripcionServiceInterface } from '../../../../interfaces/pagoInscripcion.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';

const NOMBRE_COLEGIO_LINEA1 = 'COLEGIO CRISTIANO';
const NOMBRE_COLEGIO_LINEA2 = '“INFANTES DEL SUR”';
const DIRECCION_COLEGIO = 'COLONIA LAS GOLONDRINAS, ESCUINTLA';

const COLOR_TEXTO = '#000000';
const COLOR_GRIS = '#595959';
const COLOR_GRIS_CLARO = '#F0F0F0';
const COLOR_BORDE = '#D0D0D0';

// La propuesta está construida sobre hoja carta, con un bloque de contenido de 452 pt.
const MARGEN_IZQ = 80;
const MARGEN_DER = 532;
const ANCHO_CONTENIDO = MARGEN_DER - MARGEN_IZQ;

const FUENTE_ARIAL_NEGRITA = 'Arial-Bold';
const FUENTE_TIMES_NEGRITA = 'TimesNewRoman-Bold';

function resolverRutaFuente(nombreArchivo: string): string | undefined {
  const candidatos = [
    path.join(process.env.WINDIR ?? 'C:\\Windows', 'Fonts', nombreArchivo),
    path.join('C:\\Windows', 'Fonts', nombreArchivo),
  ];
  return candidatos.find((ruta) => fs.existsSync(ruta));
}

function registrarFuentesInstitucionales(doc: PDFKit.PDFDocument): void {
  // Se conserva un respaldo de fuentes nativas para entornos sin las fuentes de Windows.
  const rutaArial = resolverRutaFuente('arialbd.ttf');
  const rutaTimes = resolverRutaFuente('timesbd.ttf');

  doc.registerFont(FUENTE_ARIAL_NEGRITA, rutaArial ?? 'Helvetica-Bold');
  doc.registerFont(FUENTE_TIMES_NEGRITA, rutaTimes ?? 'Times-Bold');
}

function resolverRutaLogo(): string {
  const rutaPorDefecto = path.join(__dirname, '../../../../assets/logo_colegio.jpeg');
  const candidatos = [
    rutaPorDefecto,
    path.join(process.cwd(), 'src/assets/logo_colegio.jpeg'),
    path.join(process.cwd(), 'dist/assets/logo_colegio.jpeg'),
  ];
  return candidatos.find((ruta) => fs.existsSync(ruta)) ?? rutaPorDefecto;
}

function asegurarEspacio(doc: PDFKit.PDFDocument, y: number, alturaNecesaria = 40): number {
  if (y + alturaNecesaria > doc.page.height - doc.page.margins.bottom) {
    doc.addPage();
    return doc.page.margins.top;
  }
  return y;
}

function sanearParaNombreArchivo(valor: string): string {
  return valor.replace(/[^A-Za-z0-9_-]/g, '');
}

// El grado se guarda en minúscula en la BD para evitar duplicados (ej. "primero"):
// se capitaliza solo para mostrarlo en el reporte.
function capitalizarTexto(valor: string): string {
  return valor
    .trim()
    .split(/\s+/)
    .map(
      (palabra) =>
        palabra.charAt(0).toLocaleUpperCase('es-GT') + palabra.slice(1).toLocaleLowerCase('es-GT'),
    )
    .join(' ');
}

export class IngresoInscripcionReporte {
  constructor(private pagoInscripcionService: PagoInscripcionServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.pagoInscripcionService.generarDatosReporte(
      fechaInicio,
      fechaFin,
      idCiclo,
    );

    const totalAlumnos = datos.pagos.reduce((acc, pago) => acc + pago.detalle.length, 0);
    const totalPagos = datos.pagos.length;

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
      .text('REPORTE DE INGRESOS POR INSCRIPCIONES', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc
      .fontSize(10)
      .fillColor(COLOR_GRIS)
      .font('Helvetica')
      .text(
        `Resumen de pagos de inscripción correspondientes al ciclo escolar ${datos.ciclo.anio}`,
        MARGEN_IZQ,
        160,
        {
          width: ANCHO_CONTENIDO,
          align: 'center',
        },
      );

    doc
      .strokeColor(COLOR_TEXTO)
      .lineWidth(1.5)
      .moveTo(MARGEN_IZQ, 182)
      .lineTo(MARGEN_DER, 182)
      .stroke();

    // ===== DATOS DE LA CONSULTA =====
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('PERÍODO', MARGEN_IZQ, 194);
    doc.text('CICLO ESCOLAR', 230, 194, { width: 130, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', 380, 194, { width: 152 });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(`${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`, MARGEN_IZQ, 212, {
      width: 150,
    });
    doc.text(String(datos.ciclo.anio), 230, 212, { width: 130, align: 'center' });
    doc.text(fechaGeneracionCliente, 380, 212, { width: 152 });

    let y = 247;

    // ===== RESUMEN GENERAL =====
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('RESUMEN GENERAL', MARGEN_IZQ, y);
    y += 23;

    const anchoColumna = ANCHO_CONTENIDO / 3;
    const alturaEncabezadoBox = 24;
    const alturaValorBox = 34;
    const yBox = y;

    doc.rect(MARGEN_IZQ, yBox, ANCHO_CONTENIDO, alturaEncabezadoBox).fill(COLOR_GRIS_CLARO);
    doc
      .rect(MARGEN_IZQ, yBox, ANCHO_CONTENIDO, alturaEncabezadoBox + alturaValorBox)
      .strokeColor(COLOR_BORDE)
      .lineWidth(1)
      .stroke();
    doc
      .strokeColor(COLOR_BORDE)
      .moveTo(MARGEN_IZQ + anchoColumna, yBox)
      .lineTo(MARGEN_IZQ + anchoColumna, yBox + alturaEncabezadoBox + alturaValorBox)
      .stroke();
    doc
      .moveTo(MARGEN_IZQ + anchoColumna * 2, yBox)
      .lineTo(MARGEN_IZQ + anchoColumna * 2, yBox + alturaEncabezadoBox + alturaValorBox)
      .stroke();

    const etiquetasResumen = ['ALUMNOS INSCRITOS', 'INGRESOS TOTALES', 'PAGOS REGISTRADOS'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumna * i, yBox + 8, {
        width: anchoColumna,
        align: 'center',
      });
    });

    const valoresResumen = [
      String(totalAlumnos),
      `Q${formatearMoneda(datos.totalGeneral)}`,
      String(totalPagos),
    ];
    doc.fontSize(16).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    valoresResumen.forEach((valor, i) => {
      doc.text(valor, MARGEN_IZQ + anchoColumna * i, yBox + alturaEncabezadoBox + 10, {
        width: anchoColumna,
        align: 'center',
      });
    });

    y = yBox + alturaEncabezadoBox + alturaValorBox + 25;

    // ===== DETALLE DE PAGOS DE INSCRIPCIÓN =====
    y = asegurarEspacio(doc, y, 70);
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('DETALLE DE PAGOS DE INSCRIPCIÓN', MARGEN_IZQ, y);
    y += 20;

    const colEncargado = MARGEN_IZQ;
    const anchoEncargado = 75;
    const colAlumno = colEncargado + anchoEncargado;
    const anchoAlumno = 75;
    const colGrado = colAlumno + anchoAlumno;
    const anchoGrado = 45;
    const colMontoBase = colGrado + anchoGrado;
    const anchoMontoBase = 50;
    const colDescuento = colMontoBase + anchoMontoBase;
    const anchoDescuento = 50;
    const colDescuentoAdicional = colDescuento + anchoDescuento;
    const anchoDescuentoAdicional = 50;
    const colSubtotal = colDescuentoAdicional + anchoDescuentoAdicional;
    const anchoSubtotal = 55;
    const colFecha = colSubtotal + anchoSubtotal;
    const anchoFecha = 52;

    doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
    doc.fontSize(7.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    doc.text('Encargado', colEncargado + 4, y + 6, { width: anchoEncargado - 4 });
    doc.text('Alumno', colAlumno + 4, y + 6, { width: anchoAlumno - 4 });
    doc.text('Grado', colGrado + 4, y + 6, { width: anchoGrado - 4 });
    doc.text('Monto base', colMontoBase, y + 6, { width: anchoMontoBase, align: 'right' });
    doc.text('Pronto pago', colDescuento, y + 6, { width: anchoDescuento, align: 'right' });
    doc.text('Desc. adic.', colDescuentoAdicional, y + 6, {
      width: anchoDescuentoAdicional,
      align: 'right',
    });
    doc.text('Subtotal', colSubtotal, y + 6, { width: anchoSubtotal, align: 'right' });
    doc.text('Fecha', colFecha, y + 6, { width: anchoFecha, align: 'right' });
    y += 26;

    if (totalAlumnos === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Sin pagos registrados en el rango seleccionado', MARGEN_IZQ, y);
      y += 20;
    } else {
      for (const pago of datos.pagos) {
        for (const linea of pago.detalle) {
          y = asegurarEspacio(doc, y, 26);
          doc.fontSize(7.5).fillColor(COLOR_TEXTO).font('Helvetica');
          doc.text(pago.encargado ?? '', colEncargado + 4, y, { width: anchoEncargado - 4 });
          doc.text(linea.alumno ?? '', colAlumno + 4, y, { width: anchoAlumno - 4 });
          doc.text(linea.grado ? capitalizarTexto(linea.grado) : '', colGrado + 4, y, {
            width: anchoGrado - 4,
          });
          doc.text(`Q${formatearMoneda(linea.monto_base ?? 0)}`, colMontoBase, y, {
            width: anchoMontoBase,
            align: 'right',
          });
          doc.text(`-Q${formatearMoneda(linea.descuento ?? 0)}`, colDescuento, y, {
            width: anchoDescuento,
            align: 'right',
          });
          doc.text(`-Q${formatearMoneda(linea.descuento_adicional ?? 0)}`, colDescuentoAdicional, y, {
            width: anchoDescuentoAdicional,
            align: 'right',
          });
          doc.text(`Q${formatearMoneda(linea.subtotal ?? 0)}`, colSubtotal, y, {
            width: anchoSubtotal,
            align: 'right',
          });
          doc.text(formatearFecha(pago.fecha), colFecha, y, {
            width: anchoFecha,
            align: 'right',
          });
          y += 18;
        }
      }
      y = asegurarEspacio(doc, y);
      doc
        .strokeColor(COLOR_BORDE)
        .lineWidth(1)
        .moveTo(MARGEN_IZQ, y)
        .lineTo(MARGEN_DER, y)
        .stroke();
      y += 8;
      doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      doc.text('Total general', MARGEN_IZQ + 10, y, { width: 185 });
      doc.text(`Q${formatearMoneda(datos.totalGeneral)}`, colSubtotal, y, {
        width: anchoSubtotal,
        align: 'right',
      });
      y += 26;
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

    const nombreArchivo = `reporte-inscripciones-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
