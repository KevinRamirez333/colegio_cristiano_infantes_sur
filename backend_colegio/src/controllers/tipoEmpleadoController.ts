import { Request, Response } from 'express';
import { GET, PATCH, POST, PUT, before, route } from 'awilix-express';
import { TipoEmpleadoServiceInterface } from '../services/interfaces/tipoEmpleado.service.interface';
import { TipoEmpleado } from '../services/repositories/domain/tipoEmpleado';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/tipos-empleado')
export class TipoEmpleadoController {
  constructor(private tipoEmpleadoService: TipoEmpleadoServiceInterface) {}
  // La usan la gestión de tipos de empleado y la gestión de empleados (modales de
  // crear/editar y el reporte de colaboradores): basta con cualquiera de esos
  // permisos.
  @GET()
  @before(
    requierePermiso(
      ['tipos-de-empleado', 'ver'],
      ['empleados', 'crear'],
      ['empleados', 'editar'],
      ['empleados', 'reporte-colaboradores'],
    ),
  )
  public async obtenerTiposEmpleado(req: Request, res: Response) {
    try {
      const tipos = await this.tipoEmpleadoService.obtenerTiposEmpleado();
      res.status(200).send(tipos);
    } catch (error) {
      res.status(500).send('Error al obtener los tipos de empleado');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('tipos-de-empleado', 'ver'))
  public async obtenerTipoEmpleadoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const tipo = await this.tipoEmpleadoService.obtenerTipoEmpleadoPorId(id);
      if (tipo) {
        res.status(200).send(tipo);
      } else if (tipo === null) {
        res.status(404).send({ message: 'Tipo de empleado no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el tipo de empleado');
    }
  }
  @POST()
  @before(requierePermiso('tipos-de-empleado', 'crear'))
  public async crearTipoEmpleado(req: Request, res: Response) {
    try {
      const { nombre } = req.body;
      const id = await this.tipoEmpleadoService.crearTipoEmpleado(
        { nombre } as TipoEmpleado,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_tipo: id, message: 'Tipo de empleado creado exitosamente' });
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al crear el tipo de empleado') });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('tipos-de-empleado', 'editar'))
  public async actualizarTipoEmpleado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre } = req.body;
      await this.tipoEmpleadoService.actualizarTipoEmpleado(
        id,
        { nombre } as TipoEmpleado,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Tipo de empleado actualizado exitosamente' });
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el tipo de empleado') });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('tipos-de-empleado', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoTipoEmpleado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.tipoEmpleadoService.activarTipoEmpleado(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Tipo de empleado activado exitosamente' });
      } else {
        await this.tipoEmpleadoService.desactivarTipoEmpleado(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Tipo de empleado desactivado exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del tipo de empleado') });
    }
  }
  @route('/:id/cargos')
  @GET()
  @before(requierePermiso('tipos-de-empleado', 'gestionar-cargos'))
  public async obtenerCargosDeTipo(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const cargos = await this.tipoEmpleadoService.obtenerCargosDeTipo(id);
      res.status(200).send(cargos);
    } catch (error) {
      res.status(500).send('Error al obtener los cargos del tipo de empleado');
    }
  }
  @route('/:id/cargos/:idCargo')
  @PUT()
  @before(requierePermiso('tipos-de-empleado', 'gestionar-cargos'))
  public async asignarCargoATipo(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idCargo = parseInt(String(req.params.idCargo));
      await this.tipoEmpleadoService.asignarCargoATipo(id, idCargo, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Cargo asignado correctamente al tipo de empleado' });
    } catch (error) {
      // A diferencia de los demás catch de este archivo, aquí sí se manda el
      // mensaje real: asignarCargoATipo puede fallar por una regla de negocio
      // (el cargo ya pertenece a otro tipo), no solo por un error de servidor,
      // y el frontend necesita mostrar ese motivo específico al usuario.
      const err = error as Error;
      res.status(500).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/cargos/:idCargo/estado')
  @PATCH()
  @before(requierePermiso('tipos-de-empleado', 'gestionar-cargos'))
  public async desactivarCargoDeTipo(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idCargo = parseInt(String(req.params.idCargo));
      await this.tipoEmpleadoService.desactivarCargoDeTipo(id, idCargo, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Cargo desactivado correctamente del tipo de empleado' });
    } catch (error) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al desactivar el cargo del tipo de empleado') });
    }
  }
}
