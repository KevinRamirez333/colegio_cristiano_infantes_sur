import { GET, PATCH, POST, before, route } from 'awilix-express';
import { CicloEscolarServiceInterface } from '../services/interfaces/cicloEscolar.service.interface';
import { CicloEscolar } from '../services/repositories/domain/cicloEscolar';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/ciclo-escolar')
export class CicloEscolarController {
  constructor(private cicloEscolarService: CicloEscolarServiceInterface) {}
  // Decisión deliberada, no pendiente: sin permiso de módulo. Lo consultan ~25
  // módulos distintos (financieros, académicos y sus reportes) como catálogo de
  // referencia, casi siempre sin un gate de acción puntual específico. Enumerar cada
  // par [modulo, accion] real volvería esto una lista enorme y frágil de mantener
  // (se rompería cada vez que un módulo nuevo empiece a consultar este listado), y el
  // dato en sí no es sensible (año, descripción, fechas, estado). Solo exige estar
  // autenticado, igual que el resto de rutas.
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
  @before(requierePermiso('Ciclo-Escolar', 'ver'))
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
  @before(requierePermiso('Ciclo-Escolar', 'crear'))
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
  @before(requierePermiso('Ciclo-Escolar', 'editar'))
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
  @before(requierePermiso('Ciclo-Escolar', (req: any) => (req.body.activo ? 'reabrir' : 'cerrar')))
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
