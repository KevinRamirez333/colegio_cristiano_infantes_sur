import PDFDocument from 'pdfkit';
import fs from 'fs';
import { PlanillaServiceInterface } from '../../../../interfaces/planilla.service.interface';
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

// Nombres de mes en español, igual que src/utils/meses.ts en el frontend
// (NOMBRES_MESES[0] = Enero, mes = 1 en la BD).
const NOMBRES_MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export class SalariosReporte {
  constructor(private planillaService: PlanillaServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.planillaService.generarDatosReporte(fechaInicio, fechaFin, idCiclo);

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
      .text('REPORTE DE SALARIOS POR PERIODO', MARGEN_IZQ, 136, {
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

    const etiquetasResumen = ['CANTIDAD DE PLANILLAS', 'TOTAL PAGADO'];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumna * i, yBox + 8, {
        width: anchoColumna,
        align: 'center',
      });
    });

    const valoresResumen = [String(datos.cantidadPlanillas), `Q${formatearMoneda(datos.totalGeneral)}`];
    doc.fontSize(16).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    valoresResumen.forEach((valor, i) => {
      doc.text(valor, MARGEN_IZQ + anchoColumna * i, yBox + alturaEncabezadoBox + 10, {
        width: anchoColumna,
        align: 'center',
      });
    });

    y = yBox + alturaEncabezadoBox + alturaValorBox + 25;

    // ===== UNA SECCIÓN POR CADA PLANILLA DEL PERIODO =====
    const colEmpleado = MARGEN_IZQ + 10;
    const anchoEmpleado = 170;
    const colSalarioBase = 260;
    const anchoSalarioBase = 85;
    const colAdelantos = 345;
    const anchoAdelantos = 85;
    const colSalarioLiquido = 430;
    const anchoSalarioLiquido = 102;

    if (datos.planillas.length === 0) {
      y = asegurarEspacio(doc, y, 40);
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Sin planillas generadas en el rango seleccionado', MARGEN_IZQ, y);
      y += 20;
    } else {
      for (const planilla of datos.planillas) {
        y = asegurarEspacio(doc, y, 90);

        const nombreMes = NOMBRES_MESES[planilla.mes - 1] ?? `Mes ${planilla.mes}`;
        doc
          .fontSize(12)
          .fillColor(COLOR_TEXTO)
          .font('Helvetica-Bold')
          .text(`PLANILLA - ${nombreMes.toUpperCase()} ${planilla.anio}`, MARGEN_IZQ, y);
        doc
          .fontSize(9)
          .fillColor(COLOR_GRIS)
          .font('Helvetica')
          .text(`Fecha de pago: ${formatearFecha(planilla.fecha_pago)}`, MARGEN_IZQ, y, {
            width: ANCHO_CONTENIDO,
            align: 'right',
          });
        y += 20;

        doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
        doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
        doc.text('Empleado', colEmpleado, y + 5, { width: anchoEmpleado });
        doc.text('Salario Base', colSalarioBase, y + 5, { width: anchoSalarioBase, align: 'right' });
        doc.text('Adelantos', colAdelantos, y + 5, { width: anchoAdelantos, align: 'right' });
        doc.text('Salario Líquido', colSalarioLiquido, y + 5, {
          width: anchoSalarioLiquido,
          align: 'right',
        });
        y += 28;

        let subtotalPlanilla = 0;
        if (planilla.detalle.length === 0) {
          doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
          doc.text('Sin empleados en esta planilla', MARGEN_IZQ, y);
          y += 20;
        } else {
          doc.font('Helvetica');
          for (const linea of planilla.detalle) {
            y = asegurarEspacio(doc, y);
            subtotalPlanilla += Number(linea.salario_liquido ?? 0);
            doc.fontSize(10).fillColor(COLOR_TEXTO);
            doc.text(`${linea.nombre ?? ''} ${linea.apellido ?? ''}`.trim(), colEmpleado, y, {
              width: anchoEmpleado,
            });
            doc.text(`Q${formatearMoneda(linea.salario_base)}`, colSalarioBase, y, {
              width: anchoSalarioBase,
              align: 'right',
            });
            doc.text(`Q${formatearMoneda(linea.adelantos)}`, colAdelantos, y, {
              width: anchoAdelantos,
              align: 'right',
            });
            doc.text(`Q${formatearMoneda(linea.salario_liquido)}`, colSalarioLiquido, y, {
              width: anchoSalarioLiquido,
              align: 'right',
            });
            y += 18;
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
          doc.text('Subtotal planilla', colEmpleado, y, { width: anchoEmpleado });
          doc.text(`Q${formatearMoneda(subtotalPlanilla)}`, colSalarioLiquido, y, {
            width: anchoSalarioLiquido,
            align: 'right',
          });
          y += 26;
        }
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

    const nombreArchivo = `reporte-salarios-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
