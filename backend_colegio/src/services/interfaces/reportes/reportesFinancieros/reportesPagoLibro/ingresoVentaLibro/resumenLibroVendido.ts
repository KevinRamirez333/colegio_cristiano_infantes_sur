export interface ResumenLibroVendido {
  id_libro: number;
  nombre: string;
  // Nombres de grado separados por ", ", tal como vienen de la BD (minúsculas).
  // null si el libro no tiene ningún grado vinculado activo.
  grados: string | null;
  cantidad: number;
  monto: number;
}
