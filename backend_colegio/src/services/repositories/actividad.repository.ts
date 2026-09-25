import { Actividad } from './domain/actividad';

// Fila para el reporte "Actividades Programadas por Periodo": mismo shape que Actividad
// pero sin id_actividad/id_ciclo/descripcion (el reporte no los necesita), mismo
// criterio que FilaSuspensionParaReporte/FilaMateriaGradoReporte.
export interface FilaActividadParaReporte {
  nombre: string;
  tipo: 'académica' | 'cultural' | 'deportiva';
  fecha_actividad: string | Date | null;
  hora_inicio: string | null;
  monto: number;
  estado: 'activa' | 'anulada' | 'finalizada';
}

export interface ActividadRepository {
  crearActividad(actividad: Actividad): Promise<number>;
  obtenerActividadesPorCiclo(idCiclo: number): Promise<Actividad[]>;
  obtenerActividadPorId(id: number): Promise<Actividad | null>;
  actualizarActividad(id: number, actividad: Actividad): Promise<void>;
  activarActividad(id: number): Promise<void>;
  anularActividad(id: number): Promise<void>;
  obtenerActividadesParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaActividadParaReporte[]>;
}
