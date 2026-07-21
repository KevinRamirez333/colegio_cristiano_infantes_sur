import { GET, PATCH, POST, route } from 'awilix-express';
import { TipoEmpleadoServiceInterface } from '../services/interfaces/tipoEmpleado.service.interface';
import { TipoEmpleado } from '../services/repositories/domain/tipoEmpleado';

@route('/tipos-empleado')
export class TipoEmpleadoController {
  constructor(private tipoEmpleadoService: TipoEmpleadoServiceInterface) {}
  @GET()
  public async obtenerTiposEmpleado(req: any, res: any) {
    try {
      const tipos = await this.tipoEmpleadoService.obtenerTiposEmpleado();
      res.status(200).send(tipos);
    } catch (error) {
      res.status(500).send('Error al obtener los tipos de empleado');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerTipoEmpleadoPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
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
  public async crearTipoEmpleado(req: any, res: any) {
    try {
      const { nombre } = req.body;
      const id = await this.tipoEmpleadoService.crearTipoEmpleado({ nombre } as TipoEmpleado);
      res.status(201).send({ id_tipo: id, message: 'Tipo de empleado creado exitosamente' });
    } catch (error) {
      res.status(500).send('Error al crear el tipo de empleado');
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarTipoEmpleado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { nombre } = req.body;
      await this.tipoEmpleadoService.actualizarTipoEmpleado(id, { nombre } as TipoEmpleado);
      res.status(200).send({ message: 'Tipo de empleado actualizado exitosamente' });
    } catch (error) {
      res.status(500).send('Error al actualizar el tipo de empleado');
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoTipoEmpleado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.tipoEmpleadoService.activarTipoEmpleado(id);
        res.status(200).send({ message: 'Tipo de empleado activado exitosamente' });
      } else {
        await this.tipoEmpleadoService.desactivarTipoEmpleado(id);
        res.status(200).send({ message: 'Tipo de empleado desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del tipo de empleado');
    }
  }
}
