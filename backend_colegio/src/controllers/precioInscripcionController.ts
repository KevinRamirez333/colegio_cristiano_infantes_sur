import { Request, Response } from 'express';
import { GET, PATCH, PUT, before, route } from 'awilix-express';
import { PrecioInscripcionServiceInterface } from '../services/interfaces/precioInscripcion.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/precios-inscripcion')
export class PrecioInscripcionController {
  constructor(private precioInscripcionService: PrecioInscripcionServiceInterface) {}

  @GET()
  @before(requierePermiso('Precios-Inscripcion', 'ver'))
  public async obtenerPrecios(req: Request, res: Response) {
    try {
      const idCiclo = parseInt(String(req.query.id_ciclo));
      const precios = await this.precioInscripcionService.obtenerPrecios(idCiclo);
      res.status(200).send(precios);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  // Un solo monto para uno o varios grados (id_grados siempre es arreglo: un grado
  // desde "Editar precio"/"Nuevo Precio" puntual, varios desde "aplicar a todo un
  // nivel"). Ver guardarPrecios() en el repositorio para el porqué de unificarlos.
  @PUT()
  @before(requierePermiso('Precios-Inscripcion', 'editar'))
  public async guardarPrecio(req: Request, res: Response) {
    try {
      const { id_grados, id_ciclo, monto, motivo } = req.body;
      await this.precioInscripcionService.guardarPrecios(
        id_grados,
        id_ciclo,
        monto,
        obtenerInfoAutorBitacora(req),
        motivo ?? null,
      );
      res.status(200).send({ message: 'Precio de inscripción guardado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/:id/historial')
  @GET()
  @before(requierePermiso('Precios-Inscripcion', 'ver'))
  public async obtenerHistorial(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.precioInscripcionService.obtenerHistorialPrecio(id);
      res.status(200).send(historial);
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }

  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('Precios-Inscripcion', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async cambiarEstado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo } = req.body;
      await this.precioInscripcionService.cambiarEstado(id, activo, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: activo ? 'Precio activado exitosamente' : 'Precio desactivado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
