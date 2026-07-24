import { GET, PATCH, POST, route } from 'awilix-express';
import { CicloEscolarServiceInterface } from '../services/interfaces/cicloEscolar.service.interface';
import { CicloEscolar } from '../services/repositories/domain/cicloEscolar';

@route('/ciclo-escolar')
export class CicloEscolarController {
  constructor(private cicloEscolarService: CicloEscolarServiceInterface) {}
  @GET()
  public async obtenerCiclos(req: any, res: any) {
    try {
      const ciclos = await this.cicloEscolarService.obtenerCiclos();
      res.status(200).send(ciclos);
    } catch (error) {
      res.status(500).send('Error al obtener los ciclos escolares');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerCicloPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const ciclo = await this.cicloEscolarService.obtenerCicloPorId(id);
      if (ciclo) {
        res.status(200).send(ciclo);
      } else if (ciclo === null) {
        res.status(404).send({ message: 'Ciclo escolar no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el ciclo escolar');
    }
  }
  @POST()
  public async crearCiclo(req: any, res: any) {
    try {
      const { anio, descripcion, fecha_inicio, fecha_fin } = req.body;
      const id = await this.cicloEscolarService.crearCiclo({
        anio,
        descripcion,
        fecha_inicio,
        fecha_fin,
      } as CicloEscolar);
      res.status(201).send({ id_ciclo: id, message: 'Ciclo escolar creado exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: error?.message ?? 'Error al crear el ciclo escolar' });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarCiclo(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { anio, descripcion, fecha_inicio, fecha_fin } = req.body;
      await this.cicloEscolarService.actualizarCiclo(id, {
        anio,
        descripcion,
        fecha_inicio,
        fecha_fin,
      } as CicloEscolar);
      res.status(200).send({ message: 'Ciclo escolar actualizado exitosamente' });
    } catch (error: any) {
      res.status(400).send({ message: error?.message ?? 'Error al actualizar el ciclo escolar' });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoCiclo(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.cicloEscolarService.reabrirCiclo(id);
        res.status(200).send({ message: 'Ciclo escolar reabierto exitosamente' });
      } else {
        await this.cicloEscolarService.cerrarCiclo(id);
        res.status(200).send({ message: 'Ciclo escolar cerrado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del ciclo escolar');
    }
  }
}
