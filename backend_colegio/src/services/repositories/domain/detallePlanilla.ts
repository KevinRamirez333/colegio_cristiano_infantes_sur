export interface DetallePlanilla {
  id_detalle?: number;
  id_planilla: number;
  id_empleado: number;
  salario_base: number;
  adelantos: number;
  salario_liquido: number;
  nombre?: string;
  apellido?: string;
}
