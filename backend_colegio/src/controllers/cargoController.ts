import { Request, Response } from 'express';
import { GET, PATCH, POST, PUT, before, route } from 'awilix-express';
import { CargoServiceInterface } from '../services/interfaces/cargo.service.interface';
import { CargoCatedraticoServiceInterface } from '../services/interfaces/cargoCatedratico.service.interface';
import { Cargo } from '../services/repositories/domain/cargo';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/cargos')
export class CargoController {
  constructor(
    private cargoService: CargoServiceInterface,
    private cargoCatedraticoService: CargoCatedraticoServiceInterface,
  ) {}
  // Lo consultan, además de la propia pantalla de cargos, tipos-de-empleado (para
  // vincular cargos a un tipo) y el reporte de colaboradores (para su selector de
  // filtro, expuesto tanto en Gestión de Empleados como en Reportería): basta con
  // cualquiera de esos permisos, no hace falta tener los tres.
  @GET()
  @before(
    requierePermiso(['cargos', 'ver'], ['tipos-de-empleado', 'gestionar-cargos'], ['empleados', 'reporte-colaboradores']),
  )
  public async obtenerCargos(req: Request, res: Response) {
    try {
      const cargos = await this.cargoService.obtenerCargos();
      res.status(200).send(cargos);
    } catch (error) {
      res.status(500).send('Error al obtener los cargos');
    }
  }
  // Rutas literales antes de "/:id" para que Express no las confunda con un id
  // (mismo criterio que catedraticoController.ts y empleadoController.ts con "/selector").
  // Determinan qué cargos cuentan como catedrático: EmpleadoService los usa para
  // marcar/desmarcar automáticamente en la tabla catedraticos al crear/editar un
  // empleado, sin depender del nombre del cargo (ver catedratico.repository.mysql.ts).
  @route('/catedraticos')
  @GET()
  @before(requierePermiso('cargos', 'gestionar-catedraticos'))
  public async obtenerCargosCatedratico(req: Request, res: Response) {
    try {
      const cargos = await this.cargoCatedraticoService.obtenerCargosCatedratico();
      res.status(200).send(cargos);
    } catch (error) {
      res.status(500).send('Error al obtener los cargos de catedrático');
    }
  }
  @route('/catedraticos/:idCargo')
  @PUT()
  @before(requierePermiso('cargos', 'gestionar-catedraticos'))
  public async vincularCargoCatedratico(req: Request, res: Response) {
    try {
      const idCargo = parseInt(String(req.params.idCargo));
      await this.cargoCatedraticoService.vincularCargo(idCargo, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Cargo vinculado correctamente a catedrático' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/catedraticos/:idCargo/estado')
  @PATCH()
  @before(requierePermiso('cargos', 'gestionar-catedraticos'))
  public async desvincularCargoCatedratico(req: Request, res: Response) {
    try {
      const idCargo = parseInt(String(req.params.idCargo));
      await this.cargoCatedraticoService.desvincularCargo(idCargo, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Cargo desvinculado correctamente de catedrático' });
    } catch (error) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al desvincular el cargo de catedrático') });
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('cargos', 'ver'))
  public async obtenerCargoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const cargo = await this.cargoService.obtenerCargoPorId(id);
      if (cargo) {
        res.status(200).send(cargo);
      } else if (cargo === null) {
        res.status(404).send({ message: 'Cargo no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el cargo');
    }
  }
  @POST()
  @before(requierePermiso('cargos', 'crear'))
  public async crearCargo(req: Request, res: Response) {
    try {
      const { nombre } = req.body;
      const id = await this.cargoService.crearCargo({ nombre } as Cargo, obtenerInfoAutorBitacora(req));
      res.status(201).send({ id_cargo: id, message: 'Cargo creado exitosamente' });
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al crear el cargo') });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('cargos', 'editar'))
  public async actualizarCargo(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre } = req.body;
      await this.cargoService.actualizarCargo(id, { nombre } as Cargo, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Cargo actualizado exitosamente' });
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el cargo') });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('cargos', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoCargo(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.cargoService.activarCargo(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Cargo activado exitosamente' });
      } else {
        await this.cargoService.desactivarCargo(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Cargo desactivado exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del cargo') });
    }
  }
}
