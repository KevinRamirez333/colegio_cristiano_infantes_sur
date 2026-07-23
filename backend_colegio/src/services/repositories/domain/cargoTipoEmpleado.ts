export interface CargoTipoEmpleado {
  id_cargo: number;
  nombre: string;
  estado?: 'activo' | 'inactivo';
}
