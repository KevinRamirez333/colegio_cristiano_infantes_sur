import { EmpleadoServiceInterface } from './interfaces/empleado.service.interface';
import { EmpleadoRepository, FilaEmpleadoParaReporte } from './repositories/empleado.repository';
import { CargoRepository } from './repositories/cargo.repository';
import { TipoEmpleadoRepository } from './repositories/tipoEmpleado.repository';
import { Empleado } from './repositories/domain/empleado';
import {
  DatosReportePersonal,
  FiltroReportePersonal,
  TablaPersonalReporte,
} from './interfaces/reportes/reportesAdministrativos/reportesPersonal/personal/datosReportePersonal';

export class EmpleadoService implements EmpleadoServiceInterface {
  constructor(
    private empleadoRepository: EmpleadoRepository,
    private cargoRepository: CargoRepository,
    private tipoEmpleadoRepository: TipoEmpleadoRepository,
  ) {}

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

  private filasAEmpleados(filas: FilaEmpleadoParaReporte[]) {
    return filas.map((fila) => ({
      nombreCompleto: `${fila.nombre} ${fila.apellido}`,
      cargo: fila.cargo,
      tipo: fila.tipo,
      telefono: fila.telefono,
      fechaIngreso: fila.fecha_ingreso,
      estado: fila.estado,
    }));
  }

  async generarDatosReporte(filtro: FiltroReportePersonal): Promise<DatosReportePersonal> {
    if (filtro.criterio === 'cargo') {
      if (filtro.idCargo) {
        const cargo = await this.cargoRepository.obtenerCargoPorId(filtro.idCargo);
        if (!cargo) {
          throw new Error('Cargo no encontrado');
        }
        const filas = await this.empleadoRepository.obtenerEmpleadosParaReporte({ idCargo: filtro.idCargo });
        return {
          criterio: 'cargo',
          tablas: [{ titulo: `Cargo: ${cargo.nombre}`, empleados: this.filasAEmpleados(filas) }],
        };
      }

      // Todos los cargos: solo se arma una tabla por cada cargo que realmente tenga
      // personal asignado (si únicamente un cargo tiene empleados, sale una sola tabla
      // en vez de una vacía por cada cargo sin personal).
      const filas = await this.empleadoRepository.obtenerEmpleadosParaReporte({});
      const mapaCargos = new Map<number, { nombre: string; filas: FilaEmpleadoParaReporte[] }>();
      for (const fila of filas) {
        if (!mapaCargos.has(fila.id_cargo)) {
          mapaCargos.set(fila.id_cargo, { nombre: fila.cargo, filas: [] });
        }
        mapaCargos.get(fila.id_cargo)!.filas.push(fila);
      }
      const tablasCargo: TablaPersonalReporte[] = Array.from(mapaCargos.values())
        .sort((a, b) => a.nombre.localeCompare(b.nombre))
        .map((grupo) => ({ titulo: `Cargo: ${grupo.nombre}`, empleados: this.filasAEmpleados(grupo.filas) }));

      return { criterio: 'cargo', tablas: tablasCargo };
    }

    if (filtro.idTipo) {
      const tipo = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(filtro.idTipo);
      if (!tipo) {
        throw new Error('Tipo de empleado no encontrado');
      }
      const filas = await this.empleadoRepository.obtenerEmpleadosParaReporte({ idTipo: filtro.idTipo });
      return {
        criterio: 'tipo_empleado',
        tablas: [{ titulo: `Tipo de Empleado: ${tipo.nombre}`, empleados: this.filasAEmpleados(filas) }],
      };
    }

    // Todos los tipos: mismo criterio que "todos los cargos" arriba.
    const filas = await this.empleadoRepository.obtenerEmpleadosParaReporte({});
    const mapaTipos = new Map<number, { nombre: string; filas: FilaEmpleadoParaReporte[] }>();
    for (const fila of filas) {
      if (!mapaTipos.has(fila.id_tipo)) {
        mapaTipos.set(fila.id_tipo, { nombre: fila.tipo, filas: [] });
      }
      mapaTipos.get(fila.id_tipo)!.filas.push(fila);
    }
    const tablasTipo: TablaPersonalReporte[] = Array.from(mapaTipos.values())
      .sort((a, b) => a.nombre.localeCompare(b.nombre))
      .map((grupo) => ({ titulo: `Tipo de Empleado: ${grupo.nombre}`, empleados: this.filasAEmpleados(grupo.filas) }));

    return { criterio: 'tipo_empleado', tablas: tablasTipo };
  }
}
