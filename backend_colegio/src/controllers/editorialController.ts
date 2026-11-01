import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { EditorialServiceInterface } from '../services/interfaces/editorial.service.interface';
import { Editorial } from '../services/repositories/domain/editorial';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
import { responderError } from '../common/errores/responderError';

@route('/editoriales')
export class EditorialController {
  constructor(private editorialService: EditorialServiceInterface) {}
  // La usan la gestión de editoriales y el formulario de libros (selector): basta con
  // cualquiera de esos permisos.
  @GET()
  @before(requierePermiso(['Editoriales', 'ver'], ['libros', 'crear'], ['libros', 'editar']))
  public async obtenerEditoriales(req: Request, res: Response) {
    try {
      const editoriales = await this.editorialService.obtenerEditoriales();
      res.status(200).send(editoriales);
    } catch (error) {
      responderError(res, error, 'Error al obtener las editoriales');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('Editoriales', 'ver'))
  public async obtenerEditorialPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const editorial = await this.editorialService.obtenerEditorialPorId(id);
      if (editorial) {
        res.status(200).send(editorial);
      } else {
        res.status(404).send({ message: 'Editorial no encontrada' });
      }
    } catch (error) {
      responderError(res, error, 'Error al obtener la editorial');
    }
  }
  @POST()
  @before(requierePermiso('Editoriales', 'crear'))
  public async crearEditorial(req: Request, res: Response) {
    try {
      const { nombre } = req.body;
      const id = await this.editorialService.crearEditorial({ nombre } as Editorial, obtenerInfoAutorBitacora(req));
      res.status(201).send({ id_editorial: id, message: 'Editorial creada exitosamente' });
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('Editoriales', 'editar'))
  public async actualizarEditorial(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre } = req.body;
      await this.editorialService.actualizarEditorial(id, { nombre } as Editorial, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Editorial actualizada exitosamente' });
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('Editoriales', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoEditorial(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.editorialService.activarEditorial(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Editorial activada exitosamente' });
      } else {
        await this.editorialService.desactivarEditorial(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Editorial desactivada exitosamente' });
      }
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
}
