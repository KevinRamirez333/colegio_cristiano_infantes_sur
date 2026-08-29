import { GET, PATCH, POST, route } from 'awilix-express';
import { EntregaDocumentoServiceInterface } from '../services/interfaces/entregaDocumento.service.interface';
import { EntregaDocumento } from '../services/repositories/domain/entregaDocumento';

@route('/entrega-documentos')
export class EntregaDocumentoController {
  constructor(private entregaDocumentoService: EntregaDocumentoServiceInterface) {}
  @GET()
  public async obtenerEntregas(req: any, res: any) {
    try {
      const { id_alumno, id_ciclo } = req.query;
      const entregas = await this.entregaDocumentoService.obtenerEntregas({
        id_alumno: id_alumno ? String(id_alumno) : undefined,
        id_ciclo: id_ciclo ? parseInt(id_ciclo) : undefined,
      });
      res.status(200).send(entregas);
    } catch (error) {
      res.status(500).send('Error al obtener las entregas de documentos');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerEntregaPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const entrega = await this.entregaDocumentoService.obtenerEntregaPorId(id);
      if (entrega) {
        res.status(200).send(entrega);
      } else if (entrega === null) {
        res.status(404).send({ message: 'Entrega no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la entrega de documento');
    }
  }
  @POST()
  public async crearEntrega(req: any, res: any) {
    try {
      const { id_alumno, id_tipo_documento, id_ciclo, id_empleado, id_encargado, fecha_entrega } = req.body;
      const id = await this.entregaDocumentoService.crearEntrega({
        id_alumno,
        id_tipo_documento,
        id_ciclo,
        id_empleado,
        id_encargado,
        fecha_entrega,
      } as EntregaDocumento);
      res.status(201).send({ id_entrega: id, message: 'Entrega de documento creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id')
  @PATCH()
  public async editarEntrega(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { estado, fecha_entrega } = req.body;
      await this.entregaDocumentoService.editarEntrega(id, { estado, fecha_entrega } as EntregaDocumento);
      res.status(200).send({ message: 'Entrega de documento actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
  @route('/:id/estado')
  @PATCH()
  public async actualizarEstadoEntrega(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { activo } = req.body;
      if (activo) {
        await this.entregaDocumentoService.activarEntrega(id);
        res.status(200).send({ message: 'Entrega activada exitosamente' });
      } else {
        await this.entregaDocumentoService.anularEntrega(id);
        res.status(200).send({ message: 'Entrega anulada exitosamente' });
      }
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: err.message });
    }
  }
}
