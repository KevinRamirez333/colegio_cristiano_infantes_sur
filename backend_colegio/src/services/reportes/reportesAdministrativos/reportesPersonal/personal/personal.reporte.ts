import PDFDocument from 'pdfkit';
import fs from 'fs';
import { EmpleadoServiceInterface } from '../../../../interfaces/empleado.service.interface';
import { FiltroReportePersonal } from '../../../../interfaces/reportes/reportesAdministrativos/reportesPersonal/personal/datosReportePersonal';
import { formatearFecha } from '../../../../../common/utils/formatearFecha';
import { capitalizarTexto } from '../../../../../common/utils/capitalizarTexto';
import {
  COLOR_BORDE,
  COLOR_GRIS,
  COLOR_GRIS_CLARO,
  COLOR_TEXTO,
  DIRECCION_COLEGIO,
  FUENTE_ARIAL_NEGRITA,
  FUENTE_TIMES_NEGRITA,
  MARGEN_IZQ,
  NOMBRE_COLEGIO_LINEA1,
  NOMBRE_COLEGIO_LINEA2,
  asegurarEspacio,
  registrarFuentesInstitucionales,
  resolverRutaLogo,
  sanearParaNombreArchivo,
} from '../../../../../common/utils/reportePdfBase';

const ANCHO_NOMBRE_BASE = 170;
const ANCHO_CARGO = 110;
const ANCHO_TIPO = 110;
const ANCHO_TELEFONO = 85;
const ANCHO_FECHA = 90;

function textoEstado(estado: 'activo' | 'inactivo'): string {
  return estado === 'activo' ? 'Activo' : 'Inactivo';
}

export class PersonalReporte {
  constructor(private empleadoService: EmpleadoServiceInterface) {}

  async generarReporte(
    filtro: FiltroReportePersonal,
    fechaGeneracionCliente: string,
  ): Promise<{ doc: PDFKit.PDFDocument; nombreArchivo: string }> {
    const datos = await this.empleadoService.generarDatosReporte(filtro);

    // Cuando se elige un cargo/tipo puntual esa columna se omite (el título de la
    // sección ya lo indica); con "todos" se muestran ambas para distinguir cada fila
    // dentro de la misma tabla. El ancho que libera la columna oculta se le suma a
    // Nombre en vez de dejar espacio vacío.
    const mostrarCargo = datos.esTodos || datos.criterio !== 'cargo';
    const mostrarTipo = datos.esTodos || datos.criterio !== 'tipo_empleado';
    const anchoCargo = mostrarCargo ? ANCHO_CARGO : 0;
    const anchoTipo = mostrarTipo ? ANCHO_TIPO : 0;
    const anchoNombre = ANCHO_NOMBRE_BASE + (mostrarCargo ? 0 : ANCHO_CARGO) + (mostrarTipo ? 0 : ANCHO_TIPO);

    // Horizontal: hasta 6 columnas (Nombre / Cargo / Tipo / Teléfono / Fecha Ingreso /
    // Estado) no caben cómodas en los 452pt de contenido de una hoja carta vertical,
    // mismo criterio que Entrega de Documentación / Actividades Programadas.
    const doc = new PDFDocument({ margin: MARGEN_IZQ, size: 'LETTER', layout: 'landscape' });
    registrarFuentesInstitucionales(doc);

    const margenDerecho = doc.page.width - MARGEN_IZQ;
    const anchoContenido = margenDerecho - MARGEN_IZQ;
    const anchoPagina = doc.page.width;
    const anchoEstado = anchoContenido - anchoNombre - anchoCargo - anchoTipo - ANCHO_TELEFONO - ANCHO_FECHA;

    // ===== HEADER INSTITUCIONAL =====
    const rutaLogo = resolverRutaLogo();
    if (fs.existsSync(rutaLogo)) {
      doc.image(rutaLogo, 14, 13, { width: 86 });
    }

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
      .text('REPORTE DE COLABORADORES', MARGEN_IZQ, 136, {
        width: anchoContenido,
        align: 'center',
      });

    doc.strokeColor(COLOR_TEXTO).lineWidth(1.5).moveTo(MARGEN_IZQ, 168).lineTo(margenDerecho, 168).stroke();

    // ===== DATOS DE LA CONSULTA =====
    const anchoColumnaDatos = anchoContenido / 2;
    const xCriterio = MARGEN_IZQ;
    const xFecha = MARGEN_IZQ + anchoColumnaDatos;

    doc.fontSize(8).fillColor(COLOR_GRIS).font('Helvetica-Bold');
    doc.text('FILTRADO POR', xCriterio, 180, { width: anchoColumnaDatos, align: 'center' });
    doc.text('FECHA DE GENERACIÓN', xFecha, 180, { width: anchoColumnaDatos, align: 'center' });

    doc.fontSize(10).fillColor(COLOR_TEXTO).font('Helvetica');
    const textoCriterio =
      (datos.criterio === 'cargo' ? 'Cargo' : 'Tipo de Empleado') + (datos.esTodos ? ' (todos)' : '');
    doc.text(textoCriterio, xCriterio, 198, { width: anchoColumnaDatos, align: 'center' });
    doc.text(fechaGeneracionCliente, xFecha, 198, { width: anchoColumnaDatos, align: 'center' });

    let y = 228;

    function dibujarSubtitulo(tituloTabla: string) {
      doc
        .fontSize(11)
        .fillColor(COLOR_TEXTO)
        .font('Helvetica-Bold')
        .text(tituloTabla, MARGEN_IZQ, y, { width: anchoContenido, align: 'left' });
      y += 18;
    }

    function dibujarEncabezadoTabla() {
      doc.rect(MARGEN_IZQ, y, anchoContenido, 20).fill(COLOR_GRIS_CLARO);
      doc.fontSize(8.5).fillColor(COLOR_TEXTO).font('Helvetica-Bold');
      let x = MARGEN_IZQ;
      doc.text('Nombre Completo', x + 8, y + 6, { width: anchoNombre - 8, lineBreak: false });
      x += anchoNombre;
      if (mostrarCargo) {
        doc.text('Cargo', x, y + 6, { width: anchoCargo, lineBreak: false });
        x += anchoCargo;
      }
      if (mostrarTipo) {
        doc.text('Tipo de Empleado', x, y + 6, { width: anchoTipo, lineBreak: false });
        x += anchoTipo;
      }
      doc.text('Teléfono', x, y + 6, { width: ANCHO_TELEFONO, align: 'center', lineBreak: false });
      x += ANCHO_TELEFONO;
      doc.text('Fecha Ingreso', x, y + 6, { width: ANCHO_FECHA, align: 'center', lineBreak: false });
      x += ANCHO_FECHA;
      doc.text('Estado', x, y + 6, { width: anchoEstado, align: 'center', lineBreak: false });
      y += 28;
    }

    y = asegurarEspacio(doc, y, 20 + 28 + 18);
    dibujarSubtitulo(datos.titulo);
    dibujarEncabezadoTabla();

    if (datos.empleados.length === 0) {
      doc.fontSize(10).font('Helvetica').fillColor(COLOR_GRIS);
      doc.text('No hay personal registrado con este criterio', MARGEN_IZQ, y);
      y += 20;
    }

    doc.font('Helvetica');
    for (const empleado of datos.empleados) {
      if (y + 18 > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
        y = doc.page.margins.top;
        dibujarEncabezadoTabla();
        doc.font('Helvetica');
      }
      doc.fontSize(9.5).fillColor(COLOR_TEXTO);
      let x = MARGEN_IZQ;
      doc.text(capitalizarTexto(empleado.nombreCompleto), x + 8, y, { width: anchoNombre - 8 });
      x += anchoNombre;
      if (mostrarCargo) {
        doc.text(capitalizarTexto(empleado.cargo), x, y, { width: anchoCargo });
        x += anchoCargo;
      }
      if (mostrarTipo) {
        doc.text(capitalizarTexto(empleado.tipo), x, y, { width: anchoTipo });
        x += anchoTipo;
      }
      doc.text(empleado.telefono || '—', x, y, { width: ANCHO_TELEFONO, align: 'center' });
      x += ANCHO_TELEFONO;
      doc.text(empleado.fechaIngreso ? formatearFecha(empleado.fechaIngreso) : '—', x, y, {
        width: ANCHO_FECHA,
        align: 'center',
      });
      x += ANCHO_FECHA;
      doc.text(textoEstado(empleado.estado), x, y, { width: anchoEstado, align: 'center' });

      y += 18;
      doc
        .strokeColor(COLOR_BORDE)
        .lineWidth(0.5)
        .moveTo(MARGEN_IZQ, y - 4)
        .lineTo(margenDerecho, y - 4)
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
        width: anchoContenido,
        align: 'center',
      });

    const nombreArchivo = datos.esTodos
      ? `colaboradores-por-${datos.criterio === 'cargo' ? 'cargo' : 'tipo'}-todos.pdf`
      : `colaboradores-${sanearParaNombreArchivo(datos.titulo.replace(/\s+/g, '-'))}.pdf`;

    return { doc, nombreArchivo };
  }
}
