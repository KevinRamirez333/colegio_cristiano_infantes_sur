// Fila plana devuelta por el repositorio (un paquete puede tener varias filas, una por
// cada libro vinculado; si no tiene ninguno, id_libro/libro/monto/estado_libro vienen
// null gracias al LEFT JOIN, igual que un grado sin materias en reportesMateriasDisponibles).
export interface FilaContenidoPaquete {
  id_paquete: number;
  paquete: string;
  grado: string;
  estado_paquete: 'activo' | 'inactivo';
  id_libro: number | null;
  libro: string | null;
  monto: number | null;
  estado_libro: 'activo' | 'inactivo' | null;
}

export interface LibroDeCatalogoPaquete {
  nombre: string;
  monto: number;
  estado: 'activo' | 'inactivo';
}

export interface TablaCatalogoPaquete {
  paquete: string;
  grado: string;
  estadoPaquete: 'activo' | 'inactivo';
  libros: LibroDeCatalogoPaquete[];
}

export interface DatosReporteCatalogoPaquetes {
  tablas: TablaCatalogoPaquete[];
}
