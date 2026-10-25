import { Actividad } from './domain/actividad';
import { HistorialPrecioActividad } from './domain/historialPrecioActividad';
import { InfoAutorBitacora } from './domain/bitacora';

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
  crearActividad(actividad: Actividad, infoAutor: InfoAutorBitacora): Promise<number>;
  obtenerActividadesPorCiclo(idCiclo: number): Promise<Actividad[]>;
  obtenerActividadPorId(id: number): Promise<Actividad | null>;
  // motivo solo es obligatorio cuando el monto cambia respecto al valor actual; si
  // nombre/descripción/tipo/fecha/hora cambian pero el monto no, es opcional.
  actualizarActividad(
    id: number,
    actividad: Actividad,
    infoAutor: InfoAutorBitacora,
    motivo: string | null,
  ): Promise<void>;
  activarActividad(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  anularActividad(id: number, infoAutor: InfoAutorBitacora): Promise<void>;
  obtenerActividadesParaReporte(
    fechaInicio: string,
    fechaFin: string,
    idCiclo: number,
  ): Promise<FilaActividadParaReporte[]>;
  obtenerHistorialPrecio(idActividad: number): Promise<HistorialPrecioActividad[]>;
}
