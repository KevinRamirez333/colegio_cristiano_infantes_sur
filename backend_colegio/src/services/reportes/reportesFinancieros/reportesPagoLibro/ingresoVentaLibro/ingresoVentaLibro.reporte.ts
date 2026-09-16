import PDFDocument from 'pdfkit';
import fs from 'fs';
import { PagoLibroServiceInterface } from '../../../../interfaces/pagoLibro.service.interface';
import { formatearMoneda } from '../../../../../common/utils/formatearMoneda';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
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

// El campo `grados` de ResumenLibroVendido puede traer varios nombres de grado
// separados por ", " (un libro puede pertenecer a más de un grado).
function capitalizarListaGrados(valor: string | null): string {
  if (!valor) {
    return '';
  }
  return valor
    .split(', ')
    .map((grado) => capitalizarTexto(grado))
    .join(', ');
}

export class IngresoVentaLibroReporte {
  constructor(private pagoLibroService: PagoLibroServiceInterface) {}

  async generarReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.pagoLibroService.generarDatosReporte(fechaInicio, fechaFin, idCiclo);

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
      .text('REPORTE DE INGRESOS POR VENTA DE LIBROS', MARGEN_IZQ, 136, {
        width: ANCHO_CONTENIDO,
        align: 'center',
      });

    doc
      .fontSize(10)
      .fillColor(COLOR_GRIS)
      .font('Helvetica')
      .text(
        `Resumen de ventas de libros y paquetes correspondientes al ciclo escolar ${datos.ciclo.anio}`,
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

    const anchoColumna = ANCHO_CONTENIDO / 4;
    const alturaEncabezadoBox = 24;
    const alturaValorBox = 34;
    const yBox = y;

    doc.rect(MARGEN_IZQ, yBox, ANCHO_CONTENIDO, alturaEncabezadoBox).fill(COLOR_GRIS_CLARO);
    doc
      .rect(MARGEN_IZQ, yBox, ANCHO_CONTENIDO, alturaEncabezadoBox + alturaValorBox)
      .strokeColor(COLOR_BORDE)
      .lineWidth(1)
      .stroke();
    for (let i = 1; i < 4; i++) {
      doc
        .strokeColor(COLOR_BORDE)
        .moveTo(MARGEN_IZQ + anchoColumna * i, yBox)
        .lineTo(MARGEN_IZQ + anchoColumna * i, yBox + alturaEncabezadoBox + alturaValorBox)
        .stroke();
    }

    const etiquetasResumen = [
      'LIBROS VENDIDOS',
      'PAQUETES VENDIDOS',
      'INGRESOS TOTALES',
      'PAGOS REGISTRADOS',
    ];
    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    etiquetasResumen.forEach((etiqueta, i) => {
      doc.text(etiqueta, MARGEN_IZQ + anchoColumna * i, yBox + 8, {
        width: anchoColumna,
        align: 'center',
      });
    });

    const valoresResumen = [
      String(datos.totalLibrosVendidos),
      String(datos.totalPaquetesVendidos),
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

    // Columnas compartidas por las tablas de libros y paquetes.
    const colNombre = MARGEN_IZQ + 10;
    const anchoNombre = 150;
    const colGrado = 240;
    const anchoGrado = 140;
    const colCantidad = 380;
    const anchoCantidad = 60;
    const colMonto = 442;
    const anchoMonto = 90;

    // ===== DETALLE DE LIBROS VENDIDOS =====
    y = asegurarEspacio(doc, y, 70);
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('DETALLE DE LIBROS VENDIDOS', MARGEN_IZQ, y);
    y += 20;

    doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    doc.text('Libro', colNombre, y + 5, { width: anchoNombre });
    doc.text('Grado(s)', colGrado, y + 5, { width: anchoGrado });
    doc.text('Cantidad', colCantidad, y + 5, { width: anchoCantidad, align: 'center' });
    doc.text('Monto', colMonto, y + 5, { width: anchoMonto, align: 'right' });
    y += 28;

    if (datos.resumenLibros.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Sin libros vendidos en el rango seleccionado', MARGEN_IZQ, y);
      y += 20;
    } else {
      doc.font('Helvetica');
      let totalLibros = 0;
      for (const item of datos.resumenLibros) {
        y = asegurarEspacio(doc, y);
        totalLibros += item.monto;
        doc.fontSize(10).fillColor(COLOR_TEXTO);
        doc.text(capitalizarTexto(item.nombre), colNombre, y, { width: anchoNombre });
        doc.text(capitalizarListaGrados(item.grados), colGrado, y, { width: anchoGrado });
        doc.text(String(item.cantidad), colCantidad, y, { width: anchoCantidad, align: 'center' });
        doc.text(`Q${formatearMoneda(item.monto)}`, colMonto, y, {
          width: anchoMonto,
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
      doc.text('Total libros', colNombre, y, { width: anchoNombre });
      doc.text(`Q${formatearMoneda(totalLibros)}`, colMonto, y, {
        width: anchoMonto,
        align: 'right',
      });
      y += 26;
    }

    // ===== DETALLE DE PAQUETES VENDIDOS =====
    y = asegurarEspacio(doc, y, 70);
    doc
      .fontSize(12)
      .fillColor(COLOR_TEXTO)
      .font('Helvetica-Bold')
      .text('DETALLE DE PAQUETES VENDIDOS', MARGEN_IZQ, y);
    y += 20;

    doc.rect(MARGEN_IZQ, y, ANCHO_CONTENIDO, 20).fill(COLOR_GRIS_CLARO);
    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    doc.text('Paquete', colNombre, y + 5, { width: anchoNombre });
    doc.text('Grado', colGrado, y + 5, { width: anchoGrado });
    doc.text('Cantidad', colCantidad, y + 5, { width: anchoCantidad, align: 'center' });
    doc.text('Monto', colMonto, y + 5, { width: anchoMonto, align: 'right' });
    y += 28;

    if (datos.resumenPaquetes.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('Sin paquetes vendidos en el rango seleccionado', MARGEN_IZQ, y);
      y += 20;
    } else {
      doc.font('Helvetica');
      let totalPaquetes = 0;
      for (const item of datos.resumenPaquetes) {
        y = asegurarEspacio(doc, y);
        totalPaquetes += item.monto;
        doc.fontSize(10).fillColor(COLOR_TEXTO);
        doc.text(capitalizarTexto(item.nombre), colNombre, y, { width: anchoNombre });
        doc.text(capitalizarTexto(item.grado), colGrado, y, { width: anchoGrado });
        doc.text(String(item.cantidad), colCantidad, y, { width: anchoCantidad, align: 'center' });
        doc.text(`Q${formatearMoneda(item.monto)}`, colMonto, y, {
          width: anchoMonto,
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
      doc.text('Total paquetes', colNombre, y, { width: anchoNombre });
      doc.text(`Q${formatearMoneda(totalPaquetes)}`, colMonto, y, {
        width: anchoMonto,
        align: 'right',
      });
      y += 26;
    }

    // ===== TOTAL GENERAL =====
    y = asegurarEspacio(doc, y, 30);
    doc.fontSize(11).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
    doc.text('Total general', colNombre, y, { width: anchoNombre });
    doc.text(`Q${formatearMoneda(datos.totalGeneral)}`, colMonto, y, {
      width: anchoMonto,
      align: 'right',
    });
    y += 30;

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

    const nombreArchivo = `reporte-libros-${sanearParaNombreArchivo(fechaInicio)}_a_${sanearParaNombreArchivo(fechaFin)}.pdf`;

    return { doc, nombreArchivo };
  }
}
