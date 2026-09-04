import { GET, PATCH, POST, route } from 'awilix-express';
import { NivelEducativoServiceInterface } from '../services/interfaces/nivelEducativo.service.interface';
import { NivelEducativo } from '../services/repositories/domain/nivelEducativo';

@route('/niveles-educativos')
export class NivelEducativoController {
  constructor(private nivelEducativoService: NivelEducativoServiceInterface) {}
  @GET()
  public async obtenerNiveles(req: any, res: any) {
    try {
      const niveles = await this.nivelEducativoService.obtenerNiveles();
      res.status(200).send(niveles);
    } catch (error) {
      res.status(500).send('Error al obtener los niveles educativos');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerNivelPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const nivel = await this.nivelEducativoService.obtenerNivelPorId(id);
      if (nivel) {
        res.status(200).send(nivel);
      } else if (nivel === null) {
        res.status(404).send({ message: 'Nivel educativo no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el nivel educativo');
    }
  }
  @POST()
  public async crearNivel(req: any, res: any) {
    try {
      const { nombre, monto_mensual } = req.body;
      const id = await this.nivelEducativoService.crearNivel({
        nombre,
        monto_mensual,
      } as NivelEducativo);
      res.status(201).send({ id_nivel: id, message: 'Nivel educativo creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarNivel(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { nombre, monto_mensual, motivo, fecha_modificacion } = req.body;
      await this.nivelEducativoService.actualizarNivel(
        id,
        { nombre, monto_mensual } as NivelEducativo,
        req.usuario.id_usuario,
        motivo ?? null,
        fecha_modificacion ?? null,
      );
      res.status(200).send({ message: 'Nivel educativo actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/:id/historial-precio')
  @GET()
  public async obtenerHistorialPrecio(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const historial = await this.nivelEducativoService.obtenerHistorialPrecio(id);
      res.status(200).send(historial);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoNivel(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.nivelEducativoService.activarNivel(id);
        res.status(200).send({ message: 'Nivel educativo activado exitosamente' });
      } else {
        await this.nivelEducativoService.desactivarNivel(id);
        res.status(200).send({ message: 'Nivel educativo desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del nivel educativo');
    }
  }
}
