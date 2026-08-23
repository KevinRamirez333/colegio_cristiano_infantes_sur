export interface DescuentoInscripcion {
  id_ciclo: number;
  fecha_limite: string | null;
  monto_descuento: number;
  // false cuando nunca se ha configurado un descuento para ese ciclo (no hay
  // fila en descuento_inscripcion, se devuelven valores por defecto). El
  // frontend lo usa para saber si editar esto es una "modificación" (exige
  // motivo) o una configuración por primera vez (no lo exige).
  existe: boolean;
}

// Auditoría: solo existe una fila aquí cuando se EDITA un descuento ya
// existente (configurarlo por primera vez no genera historial).
export interface HistorialDescuentoInscripcion {
  id_historial: number;
  id_ciclo: number;
  id_usuario: number;
  usuario: string;
  fecha_limite_anterior: string | null;
  monto_anterior: number;
  fecha_limite_nueva: string | null;
  monto_nuevo: number;
  motivo: string;
  fecha_modificacion: string;
}
