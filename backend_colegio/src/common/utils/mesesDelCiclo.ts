import { MesPendiente } from '../../services/repositories/domain/controlMensualidad';

// Genera la lista de (mes, año) que cubre un ciclo escolar, mes a mes, a partir de
// fechas en texto 'YYYY-MM-DD' (nunca objetos Date: evita el corrimiento de zona
// horaria entre el servidor y la BD). Compartido entre PagoMensualidadRepositoryMySQL
// (meses pendientes de una inscripción) y BalanceFinancieroRepositoryMySQL/
// DashboardRepositoryMySQL (armar la serie mensual completa del ciclo).
export function mesesDelCiclo(fechaInicio: string, fechaFin: string): MesPendiente[] {
  const partesInicio = fechaInicio.split('-');
  const partesFin = fechaFin.split('-');
  const anioInicio = Number(partesInicio[0]);
  const mesInicio = Number(partesInicio[1]);
  const anioFin = Number(partesFin[0]);
  const mesFin = Number(partesFin[1]);
  const meses: MesPendiente[] = [];
  let anio = anioInicio;
  let mes = mesInicio;
  while (anio < anioFin || (anio === anioFin && mes <= mesFin)) {
    meses.push({ mes, anio });
    mes++;
    if (mes > 12) {
      mes = 1;
      anio++;
    }
  }
  return meses;
}
