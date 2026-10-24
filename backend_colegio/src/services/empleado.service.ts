import { EmpleadoServiceInterface } from './interfaces/empleado.service.interface';
import { EmpleadoRepository, EmpleadoSelector, FilaEmpleadoParaReporte } from './repositories/empleado.repository';
import { CargoRepository } from './repositories/cargo.repository';
import { TipoEmpleadoRepository } from './repositories/tipoEmpleado.repository';
import { CargoCatedraticoRepository } from './repositories/cargoCatedratico.repository';
import { CatedraticoRepository } from './repositories/catedratico.repository';
import { Empleado } from './repositories/domain/empleado';
import {
  DatosReportePersonal,
  FiltroReportePersonal,
} from './interfaces/reportes/reportesAdministrativos/reportesPersonal/personal/datosReportePersonal';

export class EmpleadoService implements EmpleadoServiceInterface {
  constructor(
    private empleadoRepository: EmpleadoRepository,
    private cargoRepository: CargoRepository,
    private tipoEmpleadoRepository: TipoEmpleadoRepository,
    private cargoCatedraticoRepository: CargoCatedraticoRepository,
    private catedraticoRepository: CatedraticoRepository,
  ) {}

  // El cargo elegido decide, sin depender de su nombre (ver cargo_catedratico y
  // CargoController), si el empleado debe marcarse en la tabla catedraticos.
  // Solo actúa cuando el cargo realmente cambia de "elegible" a "no elegible" (o
  // viceversa): si el cargo no cambió, o cambió entre dos cargos igual de elegibles,
  // no se toca nada, para no pisar una pausa manual hecha desde Gestión de
  // Catedráticos (ver GestionCatedratico.vue).
  private async sincronizarCatedraticoPorCambioDeCargo(
    idEmpleado: number,
    idCargoAnterior: number,
    idCargoNuevo: number,
  ): Promise<void> {
    if (idCargoAnterior === idCargoNuevo) {
      return;
    }
    const eraCatedratico = await this.cargoCatedraticoRepository.esCargoCatedratico(idCargoAnterior);
    const esCatedratico = await this.cargoCatedraticoRepository.esCargoCatedratico(idCargoNuevo);
    if (eraCatedratico === esCatedratico) {
      return;
    }
    if (esCatedratico) {
      await this.catedraticoRepository.marcarCatedratico(idEmpleado);
    } else {
      await this.catedraticoRepository.desmarcarCatedratico(idEmpleado);
    }
  }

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
      if (!/^[A-Za-z0-9]{1,13}$/.test(empleado.nit)) {
        throw new Error('El NIT solo puede contener letras y números, sin guiones, hasta 13 caracteres.');
      }
    } else {
      empleado.nit = null;
    }
    let id: number;
    try {
      id = await this.empleadoRepository.crearEmpleado(empleado);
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
    // Es un empleado nuevo: no hay cargo anterior, así que solo corresponde
    // marcarlo si el cargo elegido ya es de catedrático (nunca desmarcar).
    if (await this.cargoCatedraticoRepository.esCargoCatedratico(empleado.id_cargo)) {
      await this.catedraticoRepository.marcarCatedratico(id);
    }
    return id;
  }
  async obtenerEmpleados(): Promise<Empleado[]> {
    return await this.empleadoRepository.obtenerEmpleados();
  }
  async obtenerEmpleadosSelector(): Promise<EmpleadoSelector[]> {
    return await this.empleadoRepository.obtenerEmpleadosSelector();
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
    // Cascada: si era catedrático, se desmarca junto con el empleado (no-op si
    // nunca existió el registro en catedraticos).
    await this.catedraticoRepository.desmarcarCatedratico(id);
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
      if (!/^[A-Za-z0-9]{1,13}$/.test(empleado.nit)) {
        throw new Error('El NIT solo puede contener letras y números, sin guiones, hasta 13 caracteres.');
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
      await this.sincronizarCatedraticoPorCambioDeCargo(
        id,
        empleadoExistente.id_cargo,
        empleado.id_cargo,
      );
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

  private ordenarPor(filas: FilaEmpleadoParaReporte[], campo: 'cargo' | 'tipo'): FilaEmpleadoParaReporte[] {
    return [...filas].sort(
      (a, b) => a[campo].localeCompare(b[campo]) || a.nombre.localeCompare(b.nombre) || a.apellido.localeCompare(b.apellido),
    );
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
          esTodos: false,
          titulo: `Cargo: ${cargo.nombre}`,
          empleados: this.filasAEmpleados(filas),
        };
      }

      // Todos los cargos: una sola tabla con todo el personal, ordenada por cargo y
      // luego por nombre; la columna Cargo distingue a cada grupo dentro de la tabla.
      const filas = await this.empleadoRepository.obtenerEmpleadosParaReporte({});
      return {
        criterio: 'cargo',
        esTodos: true,
        titulo: 'Todos los Cargos',
        empleados: this.filasAEmpleados(this.ordenarPor(filas, 'cargo')),
      };
    }

    if (filtro.idTipo) {
      const tipo = await this.tipoEmpleadoRepository.obtenerTipoEmpleadoPorId(filtro.idTipo);
      if (!tipo) {
        throw new Error('Tipo de empleado no encontrado');
      }
      const filas = await this.empleadoRepository.obtenerEmpleadosParaReporte({ idTipo: filtro.idTipo });
      return {
        criterio: 'tipo_empleado',
        esTodos: false,
        titulo: `Tipo de Empleado: ${tipo.nombre}`,
        empleados: this.filasAEmpleados(filas),
      };
    }

    // Todos los tipos: mismo criterio que "todos los cargos" arriba.
    const filas = await this.empleadoRepository.obtenerEmpleadosParaReporte({});
    return {
      criterio: 'tipo_empleado',
      esTodos: true,
      titulo: 'Todos los Tipos de Empleado',
      empleados: this.filasAEmpleados(this.ordenarPor(filas, 'tipo')),
    };
  }
}
