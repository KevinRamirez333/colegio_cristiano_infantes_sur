import { EmpleadoServiceInterface } from './interfaces/empleado.service.interface';
import { EmpleadoRepository, EmpleadoSelector, FilaEmpleadoParaReporte } from './repositories/empleado.repository';
import { CargoRepository } from './repositories/cargo.repository';
import { TipoEmpleadoRepository } from './repositories/tipoEmpleado.repository';
import { Empleado } from './repositories/domain/empleado';
import { InfoAutorBitacora } from './repositories/domain/bitacora';
import { validarMotivo } from '../common/utils/validarMotivo';
import { ErrorConflicto } from '../common/errores/errorConflicto';
import { ErrorNoEncontrado } from '../common/errores/errorNoEncontrado';
import {
  DatosReportePersonal,
  FiltroReportePersonal,
} from './interfaces/reportes/reportesAdministrativos/reportesPersonal/personal/datosReportePersonal';

export class EmpleadoService implements EmpleadoServiceInterface {
  constructor(
    private empleadoRepository: EmpleadoRepository,
    private cargoRepository: CargoRepository,
    private tipoEmpleadoRepository: TipoEmpleadoRepository,
  ) {}

  // Marcar o desmarcar al empleado como catedrático según su cargo (cargo_catedratico) lo hace el
  // propio repositorio dentro de la misma transacción que guarda al empleado y su bitácora.
  async crearEmpleado(empleado: Empleado, infoAutor: InfoAutorBitacora): Promise<number> {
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
    try {
      return await this.empleadoRepository.crearEmpleado(empleado, infoAutor);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('dpi')) {
          throw new ErrorConflicto('Ya existe un empleado registrado con ese DPI.');
        }
        if (error.sqlMessage?.includes('nit') || error.sqlMessage?.includes('uq_empleado_nit')) {
          throw new ErrorConflicto('Ya existe un empleado registrado con ese NIT.');
        }
      }
      throw error;
    }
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
  async desactivarEmpleado(id: number, infoAutor: InfoAutorBitacora, motivo: string): Promise<void> {
    if (!id) {
      throw new Error('El id del empleado es requerido');
    }
    const motivoLimpio = validarMotivo(motivo, 'Debes indicar el motivo para desactivar al empleado');
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(id);
    if (!empleadoExistente) {
      throw new ErrorNoEncontrado('Empleado no encontrado');
    }
    // Cascada: si era catedrático, el repositorio lo desmarca en la misma transacción.
    await this.empleadoRepository.desactivarEmpleado(id, infoAutor, motivoLimpio);
  }
  async activarEmpleado(id: number, infoAutor: InfoAutorBitacora): Promise<void> {
    if (!id) {
      throw new Error('El id del empleado es requerido');
    }
    const empleadoExistente = await this.empleadoRepository.obtenerEmpleadoPorId(id);
    if (!empleadoExistente) {
      throw new ErrorNoEncontrado('Empleado no encontrado');
    }
    await this.empleadoRepository.activarEmpleado(id, infoAutor);
  }
  async actualizarEmpleado(
    id: number,
    empleado: Empleado,
    infoAutor: InfoAutorBitacora,
    motivoCambio?: string,
  ): Promise<void> {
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
      throw new ErrorNoEncontrado('Empleado no encontrado');
    }
    // El motivo es opcional aquí: solo es obligatorio si cambia el salario base, y eso lo decide el
    // repositorio dentro de la transacción. Si viene, se valida su largo.
    const motivoLimpio = motivoCambio?.trim() ? validarMotivo(motivoCambio, '') : null;
    try {
      await this.empleadoRepository.actualizarEmpleado(id, empleado, infoAutor, motivoLimpio);
    } catch (error: any) {
      if (error.code === 'ER_DUP_ENTRY') {
        if (error.sqlMessage?.includes('dpi')) {
          throw new ErrorConflicto('Ya existe un empleado registrado con ese DPI.');
        }
        if (error.sqlMessage?.includes('nit') || error.sqlMessage?.includes('uq_empleado_nit')) {
          throw new ErrorConflicto('Ya existe un empleado registrado con ese NIT.');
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
          throw new ErrorNoEncontrado('Cargo no encontrado');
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
        throw new ErrorNoEncontrado('Tipo de empleado no encontrado');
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
