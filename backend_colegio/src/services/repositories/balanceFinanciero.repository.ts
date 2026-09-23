export interface ConceptoMontoBalance {
  concepto: string;
  monto: number;
}

export interface BalanceFinancieroRepository {
  obtenerIngresosPorConcepto(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<ConceptoMontoBalance[]>;
  obtenerEgresosPorConcepto(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<ConceptoMontoBalance[]>;
}
