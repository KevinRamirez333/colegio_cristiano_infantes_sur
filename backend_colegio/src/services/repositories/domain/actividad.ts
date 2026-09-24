export interface Actividad {
  id_actividad?: number;
  id_ciclo: number;
  nombre: string;
  descripcion?: string | null;
  tipo: 'académica' | 'cultural' | 'deportiva';
  monto: number;
  fecha_actividad?: string | null;
  hora_inicio?: string | null;
  estado?: 'activa' | 'anulada' | 'finalizada';
}
