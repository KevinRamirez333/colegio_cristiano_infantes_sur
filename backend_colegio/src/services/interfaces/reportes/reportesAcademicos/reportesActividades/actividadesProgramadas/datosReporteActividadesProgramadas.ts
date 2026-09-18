export interface FilaActividadReporte {
  nombre: string;
  tipo: 'académica' | 'cultural' | 'deportiva';
  fechaActividad: string | Date | null;
  horaInicio: string | null;
  monto: number;
  estado: 'activa' | 'anulada';
}

export interface ResumenActividadesReporte {
  totalRegistros: number;
  activas: number;
  anuladas: number;
}

export interface DatosReporteActividadesProgramadas {
  anioCiclo: number;
  resumen: ResumenActividadesReporte;
  filas: FilaActividadReporte[];
}
