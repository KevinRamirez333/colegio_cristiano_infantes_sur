import PDFDocument from 'pdfkit';
import fs from 'fs';
import { AdelantoServiceInterface } from '../../../../interfaces/adelanto.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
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

function capitalizarEstado(estado: string): string {
  return estado.charAt(0).toUpperCase() + estado.slice(1);
}

export class AdelantosReporte {
  constructor(private adelantoService: AdelantoServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.adelantoService.generarDatosReporte(fechaInicio, fechaFin, idCiclo);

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
      .text('REPORTE DE ADELANTOS SALARIALES', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc
      .strokeColor(COLOR_TEXTO)
      .lineWidth(1.5)
      .moveTo(MARGEN_IZQ, 168)
      .lineTo(MARGEN_DER, 168)
      .stroke();

    // ===== DATOS DE LA CONSULTA =====
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('PERÍODO', MARGEN_IZQ, 180);
    doc.text('CICLO ESCOLAR', 230, 180, { width: 130, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', 380, 180, { width: 152 });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    doc.text(`${formatearFecha(fechaInicio)} al ${formatearFecha(fechaFin)}`, MARGEN_IZQ, 198, {
      width: 150,
    });
    doc.text(String(datos.ciclo.anio), 230, 198, { width: 130, align: 'center' });
    doc.text(fechaGeneracionCliente, 380, 198, { width: 152 });

    let y = 233;

    // ===== RESUMEN GENERAL =====
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('RESUMEN GENERAL', MARGEN_IZQ, y);
    y += 23;

    const anchoColumna = ANCHO_CONTENIDO / 2;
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

    const etiquetasResumen = ['CANTIDAD DE ADELANTOS', 'ADELANTOS TOTALES'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumna * i, yBox + 8, {
        width: anchoColumna,
        align: 'center',
      });
    });

    const valoresResumen = [String(datos.cantidadAdelantos), `Q${formatearMoneda(datos.totalGeneral)}`];
    doc.fontSize(16).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    valoresResumen.forEach((valor, i) => {
      doc.text(valor, MARGEN_IZQ + anchoColumna * i, yBox + alturaEncabezadoBox + 10, {
        width: anchoColumna,
        align: 'center',
      });
    });

    y = yBox + alturaEncabezadoBox + alturaValorBox + 25;

    // ===== DETALLE DE ADELANTOS =====
    y = asegurarEspacio(doc, y, 70);
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('DETALLE DE ADELANTOS', MARGEN_IZQ, y);
    y += 20;

    const colFecha = MARGEN_IZQ + 10;
    const anchoFecha = 50;
    const colEmpleado = 145;
    const anchoEmpleado = 125;
    const colMotivo = 280;
    const anchoMotivo = 100;
    const colMonto = 390;
    const anchoMonto = 60;
    const colEstado = 460;
    const anchoEstado = 72;

    doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    doc.text('Fecha', colFecha, y + 5, { width: anchoFecha });
    doc.text('Empleado', colEmpleado, y + 5, { width: anchoEmpleado });
    doc.text('Motivo', colMotivo, y + 5, { width: anchoMotivo });
    doc.text('Monto', colMonto, y + 5, { width: anchoMonto, align: 'right' });
    doc.text('Estado', colEstado, y + 5, { width: anchoEstado, align: 'center' });
    y += 28;

    if (datos.adelantos.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Sin adelantos registrados en el rango seleccionado', MARGEN_IZQ, y);
      y += 20;
    } else {
      doc.font('Helvetica');
      // La altura de cada fila ya no es fija: crece si el motivo o el nombre del
      // empleado necesitan más de una línea, mismo patrón que
      // encargadosGrado.reporte.ts (doc.heightOfString).
      const ALTO_FILA_MIN = 18;
      for (const adelanto of datos.adelantos) {
        const textoEmpleado = `${adelanto.nombre ?? ''} ${adelanto.apellido ?? ''}`.trim();
        const textoMotivo = adelanto.motivo?.trim() || '—';
        const alturaEmpleado = doc.fontSize(10).heightOfString(textoEmpleado, { width: anchoEmpleado });
        const alturaMotivo = doc.fontSize(9).heightOfString(textoMotivo, { width: anchoMotivo });
        const alturaFila = Math.max(ALTO_FILA_MIN, alturaEmpleado, alturaMotivo);

        y = asegurarEspacio(doc, y, alturaFila + 10);
        doc.fontSize(10).fillColor(COLOR_TEXTO);
        doc.text(formatearFecha(adelanto.fecha), colFecha, y, { width: anchoFecha });
        doc.text(textoEmpleado, colEmpleado, y, { width: anchoEmpleado });
        doc.fontSize(9).text(textoMotivo, colMotivo, y, { width: anchoMotivo });
        doc.fontSize(10).text(`Q${formatearMoneda(adelanto.monto_total)}`, colMonto, y, {
          width: anchoMonto,
          align: 'right',
        });
        doc.text(capitalizarEstado(adelanto.estado ?? ''), colEstado, y, {
          width: anchoEstado,
          align: 'center',
        });
        y += alturaFila + 10;
      }
      y = asegurarEspacio(doc, y);
      doc
        .strokeColor(COLOR_BORDE)
        .lineWidth(1)
        .moveTo(MARGEN_IZQ, y)
        .lineTo(MARGEN_DER, y)
        .stroke();
      y += 8;
      doc.font('Helvetica-Bold');
      doc.text('Total general', colEmpleado, y, { width: anchoEmpleado });
      doc.text(`Q${formatearMoneda(datos.totalGeneral)}`, colMonto, y, {
        width: anchoMonto,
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

    const nombreArchivo = `reporte-adelantos-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
