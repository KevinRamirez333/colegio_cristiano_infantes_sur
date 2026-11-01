// Números de mes (1-12) que cubre un ciclo escolar, de fecha_inicio a fecha_fin. Mismo
// cálculo que mesesDelCiclo del backend; se leen mes y año del texto de la fecha (nunca
// con new Date) para evitar el corrimiento de zona horaria.
export function mesesDeCiclo(fechaInicio: string, fechaFin: string): number[] {
  const [anioInicio, mesInicio] = String(fechaInicio).split('T')[0]!.split('-').map(Number);
  const [anioFin, mesFin] = String(fechaFin).split('T')[0]!.split('-').map(Number);
  if (!anioInicio || !mesInicio || !anioFin || !mesFin) return [];
  const meses: number[] = [];
  let anio = anioInicio;
  let mes = mesInicio;
  while (anio < anioFin || (anio === anioFin && mes <= mesFin)) {
    meses.push(mes);
    mes++;
    if (mes > 12) {
      mes = 1;
      anio++;
    }
  }
  return meses;
}

// Nombres de mes en español, usados por Salarios (selector de mes al generar
// una planilla, listado y detalle). NOMBRES_MESES[0] = Enero (mes = 1 en la BD).
export const NOMBRES_MESES = [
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
