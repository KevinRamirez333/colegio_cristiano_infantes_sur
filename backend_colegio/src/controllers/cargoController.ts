import { GET, PATCH, POST, before, route } from 'awilix-express';
import { CargoServiceInterface } from '../services/interfaces/cargo.service.interface';
import { Cargo } from '../services/repositories/domain/cargo';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/cargos')
export class CargoController {
  constructor(private cargoService: CargoServiceInterface) {}
  // Lo consultan, además de la propia pantalla de cargos, tipos-de-empleado (para
  // vincular cargos a un tipo) y el reporte de colaboradores (para su selector de
  // filtro, expuesto tanto en Gestión de Empleados como en Reportería): basta con
  // cualquiera de esos permisos, no hace falta tener los tres.
  @GET()
  @before(
    requierePermiso(['cargos', 'ver'], ['tipos-de-empleado', 'gestionar-cargos'], ['empleados', 'reporte-colaboradores']),
  )
  public async obtenerCargos(req: any, res: any) {
    try {
      const cargos = await this.cargoService.obtenerCargos();
      res.status(200).send(cargos);
    } catch (error) {
      res.status(500).send('Error al obtener los cargos');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('cargos', 'ver'))
  public async obtenerCargoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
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
  public async crearCargo(req: any, res: any) {
    try {
      const { nombre } = req.body;
      const id = await this.cargoService.crearCargo({ nombre } as Cargo);
      res.status(201).send({ id_cargo: id, message: 'Cargo creado exitosamente' });
    } catch (error) {
      res.status(500).send('Error al crear el cargo');
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('cargos', 'editar'))
  public async actualizarCargo(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { nombre } = req.body;
      await this.cargoService.actualizarCargo(id, { nombre } as Cargo);
      res.status(200).send({ message: 'Cargo actualizado exitosamente' });
    } catch (error) {
      res.status(500).send('Error al actualizar el cargo');
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('cargos', (req: any) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoCargo(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.cargoService.activarCargo(id);
        res.status(200).send({ message: 'Cargo activado exitosamente' });
      } else {
        await this.cargoService.desactivarCargo(id);
        res.status(200).send({ message: 'Cargo desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del cargo');
    }
  }
}
