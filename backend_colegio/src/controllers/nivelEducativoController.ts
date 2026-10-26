import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { NivelEducativoServiceInterface } from '../services/interfaces/nivelEducativo.service.interface';
import { NivelEducativo } from '../services/repositories/domain/nivelEducativo';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/niveles-educativos')
export class NivelEducativoController {
  constructor(private nivelEducativoService: NivelEducativoServiceInterface) {}
  // Grados y Pago-Mensualidades también consultan este listado como referencia: basta
  // con tener permiso de "ver" en cualquiera de esas pantallas, no hace falta el de
  // nivel-educativo.
  @GET()
  @before(requierePermiso(['nivel-educativo', 'ver'], ['grados', 'ver'], ['Pago-Mensualidades', 'ver']))
  public async obtenerNiveles(req: Request, res: Response) {
    try {
      const niveles = await this.nivelEducativoService.obtenerNiveles();
      res.status(200).send(niveles);
    } catch (error) {
      res.status(500).send('Error al obtener los niveles educativos');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('nivel-educativo', 'ver'))
  public async obtenerNivelPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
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
  @before(requierePermiso('nivel-educativo', 'crear'))
  public async crearNivel(req: Request, res: Response) {
    try {
      const { nombre, monto_mensual } = req.body;
      const id = await this.nivelEducativoService.crearNivel(
        {
          nombre,
          monto_mensual,
        } as NivelEducativo,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_nivel: id, message: 'Nivel educativo creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('nivel-educativo', 'editar'))
  public async actualizarNivel(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre, monto_mensual, motivo } = req.body;
      await this.nivelEducativoService.actualizarNivel(
        id,
        { nombre, monto_mensual } as NivelEducativo,
        obtenerInfoAutorBitacora(req),
        motivo ?? null,
      );
      res.status(200).send({ message: 'Nivel educativo actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/:id/historial-precio')
  @GET()
  @before(requierePermiso('nivel-educativo', 'ver'))
  public async obtenerHistorialPrecio(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.nivelEducativoService.obtenerHistorialPrecio(id);
      res.status(200).send(historial);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('nivel-educativo', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoNivel(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo } = req.body;
      if (activo) {
        await this.nivelEducativoService.activarNivel(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Nivel educativo activado exitosamente' });
      } else {
        await this.nivelEducativoService.desactivarNivel(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Nivel educativo desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del nivel educativo');
    }
  }
}
