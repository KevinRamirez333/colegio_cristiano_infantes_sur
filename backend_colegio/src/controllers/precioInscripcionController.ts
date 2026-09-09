import { GET, PATCH, PUT, before, route } from 'awilix-express';
import { PrecioInscripcionRepository } from '../services/repositories/precioInscripcion.repository';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';

@route('/precios-inscripcion')
export class PrecioInscripcionController {
  constructor(private precioInscripcionRepository: PrecioInscripcionRepository) {}

  @GET()
  @before(requierePermiso('Precios-Inscripcion', 'ver'))
  public async obtenerPrecios(req: any, res: any) {
    try {
      const idCiclo = parseInt(req.query.id_ciclo);
      if (!idCiclo) {
        res.status(400).send({ message: 'El id_ciclo es requerido' });
        return;
      }
      const precios = await this.precioInscripcionRepository.obtenerPreciosPorCiclo(idCiclo);
      res.status(200).send(precios);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los precios de inscripción' });
    }
  }

  @PUT()
  @before(requierePermiso('Precios-Inscripcion', 'editar'))
  public async guardarPrecio(req: any, res: any) {
    try {
      const { id_grado, id_ciclo, monto, motivo, fecha_modificacion } = req.body;
      if (!id_grado || !id_ciclo) {
        res.status(400).send({ message: 'El grado y el ciclo son requeridos' });
        return;
      }
      if (monto === undefined || monto === null || Number(monto) < 0) {
        res.status(400).send({ message: 'El monto debe ser mayor o igual a 0' });
        return;
      }
      await this.precioInscripcionRepository.guardarPrecio(
        id_grado,
        id_ciclo,
        Number(monto),
        req.usuario.id_usuario,
        motivo ?? null,
        fecha_modificacion,
      );
      res.status(200).send({ message: 'Precio de inscripción guardado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }

  @route('/:id/historial')
  @GET()
  @before(requierePermiso('Precios-Inscripcion', 'ver'))
  public async obtenerHistorial(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const historial = await this.precioInscripcionRepository.obtenerHistorialPrecio(id);
      res.status(200).send(historial);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener el historial del precio' });
    }
  }

  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('Precios-Inscripcion', (req: any) => (req.body.activo ? 'activar' : 'desactivar')))
  public async cambiarEstado(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (typeof activo !== 'boolean') {
        res.status(400).send({ message: 'El campo activo es requerido y debe ser booleano' });
        return;
      }
      await this.precioInscripcionRepository.cambiarEstado(id, activo);
      res.status(200).send({ message: activo ? 'Precio activado exitosamente' : 'Precio desactivado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
