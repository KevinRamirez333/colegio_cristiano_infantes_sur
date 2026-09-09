import { GET, PATCH, POST, before, route } from 'awilix-express';
import { EmpleadoServiceInterface } from '../services/interfaces/empleado.service.interface';
import { Empleado } from '../services/repositories/domain/empleado';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/empleados')
export class EmpleadoController {
  constructor(private empleadoService: EmpleadoServiceInterface) {}
  // Sin permiso de módulo: adelantos, entrega-documentos y usuarios también consultan
  // este listado como referencia para sus combos de empleados.
  @GET()
  public async obtenerEmpleados(req: any, res: any) {
    try {
      const empleados = await this.empleadoService.obtenerEmpleados();
      res.status(200).send(empleados);
    } catch (error) {
      res.status(500).send('Error al obtener los empleados');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerEmpleadoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const empleado = await this.empleadoService.obtenerEmpleadoPorId(id);
      if (empleado) {
        res.status(200).send(empleado);
      } else if (empleado === null) {
        res.status(404).send({ message: 'Empleado no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el empleado');
    }
  }
  @POST()
  @before(requierePermiso('empleados', 'crear'))
  public async crearEmpleado(req: any, res: any) {
    try {
      const {
        id_tipo,
        id_cargo,
        nombre,
        apellido,
        dpi,
        nit,
        direccion,
        telefono,
        fecha_ingreso,
        salario_base,
      } = req.body;
      const id = await this.empleadoService.crearEmpleado({
        id_tipo,
        id_cargo,
        nombre,
        apellido,
        dpi,
        nit,
        direccion,
        telefono,
        fecha_ingreso,
        salario_base,
      } as Empleado);
      res.status(201).send({ id_empleado: id, message: 'Empleado creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('empleados', 'editar'))
  public async actualizarEmpleado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const {
        id_tipo,
        id_cargo,
        nombre,
        apellido,
        dpi,
        nit,
        direccion,
        telefono,
        fecha_ingreso,
        salario_base,
      } = req.body;
      await this.empleadoService.actualizarEmpleado(id, {
        id_tipo,
        id_cargo,
        nombre,
        apellido,
        dpi,
        nit,
        direccion,
        telefono,
        fecha_ingreso,
        salario_base,
      } as Empleado);
      res.status(200).send({ message: 'Empleado actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('empleados', (req: any) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoEmpleado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.empleadoService.activarEmpleado(id);
        res.status(200).send({ message: 'Empleado activado exitosamente' });
      } else {
        await this.empleadoService.desactivarEmpleado(id);
        res.status(200).send({ message: 'Empleado desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del empleado');
    }
  }
}
