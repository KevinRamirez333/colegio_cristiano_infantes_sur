import { EmpleadoServiceInterface } from './interfaces/empleado.service.interface';
import { EmpleadoRepository } from './repositories/empleado.repository';
import { Empleado } from './repositories/domain/empleado';

export class EmpleadoService implements EmpleadoServiceInterface {
  constructor(private empleadoRepository: EmpleadoRepository) {}

  async crearEmpleado(empleado: Empleado): Promise<number> {
    if (
      !empleado.id_tipo ||
      !empleado.id_cargo ||
      !empleado.nombre ||
      !empleado.apellido ||
      !empleado.direccion ||
      !empleado.telefono ||
      !empleado.dpi ||
      !empleado.fecha_ingreso
    ) {
      throw new Error('Faltan datos para crear el empleado');
    }
    if (!/^\d{13}$/.test(empleado.dpi)) {
      throw new Error('El DPI debe tener 13 dígitos.');
    }
    if (!/^\d{8}$/.test(empleado.telefono)) {
      throw new Error('El teléfono debe tener 8 dígitos numéricos.');
    }
    if (empleado.nit) {
      if (!/^\d+$/.test(empleado.nit)) {
        throw new Error('El NIT solo debe contener números, sin guiones.');
      }
    } else {
      empleado.nit = null;
    }
    try {
      return await this.empleadoRepository.crearEmpleado(empleado);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('dpi')) {
          throw new Error('Ya existe un empleado registrado con ese DPI.');
        }
        if (error.sqlMessage?.includes('nit') || error.sqlMessage?.includes('uq_empleado_nit')) {
          throw new Error('Ya existe un empleado registrado con ese NIT.');
        }
      }
      throw error;
    }
  }
  async obtenerEmpleados(): Promise<Empleado[]> {
    return await this.empleadoRepository.obtenerEmpleados();
  }
  async obtenerEmpleadoPorId(id: number): Promise<Empleado | null> {
    if (!id) {
      throw new Error('El id del empleado es requerido');
    }
    return await this.empleadoRepository.obtenerEmpleadoPorId(id);
  }
  async desactivarEmpleado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del empleado es requerido');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(id);
    if (!empleadoExistente) {
      throw new Error('Empleado no encontrado');
    }
    await this.empleadoRepository.desactivarEmpleado(id);
  }
  async activarEmpleado(id: number): Promise<void> {
    if (!id) {
      throw new Error('El id del empleado es requerido');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(id);
    if (!empleadoExistente) {
      throw new Error('Empleado no encontrado');
    }
    await this.empleadoRepository.activarEmpleado(id);
  }
  async actualizarEmpleado(id: number, empleado: Empleado): Promise<void> {
    if (
      !id ||
      !empleado.id_tipo ||
      !empleado.id_cargo ||
      !empleado.nombre ||
      !empleado.apellido ||
      !empleado.direccion ||
      !empleado.telefono ||
      !empleado.dpi ||
      !empleado.fecha_ingreso
    ) {
      throw new Error('Faltan datos para actualizar el empleado');
    }
    if (!/^\d{13}$/.test(empleado.dpi)) {
      throw new Error('El DPI debe tener 13 dígitos.');
    }
    if (!/^\d{8}$/.test(empleado.telefono)) {
      throw new Error('El teléfono debe tener 8 dígitos numéricos.');
    }
    if (empleado.nit) {
      if (!/^\d+$/.test(empleado.nit)) {
        throw new Error('El NIT solo debe contener números, sin guiones.');
      }
    } else {
      empleado.nit = null;
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(id);
    if (!empleadoExistente) {
      throw new Error('Empleado no encontrado');
    }
    try {
      await this.empleadoRepository.actualizarEmpleado(id, empleado);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('dpi')) {
          throw new Error('Ya existe un empleado registrado con ese DPI.');
        }
        if (error.sqlMessage?.includes('nit') || error.sqlMessage?.includes('uq_empleado_nit')) {
          throw new Error('Ya existe un empleado registrado con ese NIT.');
        }
      }
      throw error;
    }
  }
}
