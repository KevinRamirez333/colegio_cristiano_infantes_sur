export interface CicloEscolar {
  id_ciclo?: number;
  anio: number;
  descripcion?: string | null;
  fecha_inicio: string;
  fecha_fin: string;
  estado?: 'activo' | 'cerrado' | 'anulado';
}

// Cuántos registros vigentes (no anulados) tiene un ciclo en un módulo; sirve para
// explicar por qué no se puede anular (ver cicloEscolar.service.ts -> anularCiclo).
export interface RegistrosVigentesCiclo {
  modulo: string;
  cantidad: number;
}
