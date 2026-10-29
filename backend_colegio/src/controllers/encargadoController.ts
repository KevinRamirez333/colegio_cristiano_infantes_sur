import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { EncargadoServiceInterface } from '../services/interfaces/encargado.service.interface';
import { Encargado } from '../services/repositories/domain/encargado';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { EncargadosGradoReporte } from '../services/reportes/reportesAdministrativos/reportesEncargados/encargadosGrado/encargadosGrado.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { fechaEmision } from '../common/utils/fechaEmision';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/encargados')
export class EncargadoController {
  constructor(
    private encargadoService: EncargadoServiceInterface,
    private encargadosGradoReporte: EncargadosGradoReporte,
  ) {}
  // Entrega-Documentos necesita el listado completo (no el selector reducido) porque
  // resuelve el nombre de encargados en entregas históricas, incluyendo encargados que
  // ya estén inactivos; el selector de abajo solo trae activos.
  @GET()
  @before(requierePermiso(['encargados', 'ver'], ['entrega-documentos', 'ver']))
  public async obtenerEncargados(req: Request, res: Response) {
    try {
      const encargados = await this.encargadoService.obtenerEncargados();
      res.status(200).send(encargados);
    } catch (error) {
      res.status(500).send('Error al obtener los encargados');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id.
  // La usan los buscadores de pagos (actividades/uniformes/mensualidades/libros/
  // inscripciones) y el modal de encargados de un alumno: cada par es la acción concreta
  // que ya gatea ese catálogo en el frontend (normalmente "crear", porque el catálogo
  // solo alimenta el modal de creación), basta con tener cualquiera de ellos, no hace
  // falta el de encargados.
  @route('/selector')
  @GET()
  @before(
    requierePermiso(
      ['encargados', 'ver'],
      ['Pago-Actividades', 'crear'],
      ['Pago-Uniformes', 'crear'],
      ['Pago-Mensualidades', 'crear'],
      ['Pago-Libros', 'crear'],
      ['Pago-Inscripciones', 'crear'],
      ['alumnos', 'gestionar-encargados'],
    ),
  )
  public async obtenerEncargadosSelector(req: Request, res: Response) {
    try {
      const encargados = await this.encargadoService.obtenerEncargadosSelector();
      res.status(200).send(encargados);
    } catch (error) {
      res.status(500).send('Error al obtener los encargados');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('encargados', 'ver'))
  public async obtenerEncargadoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const encargado = await this.encargadoService.obtenerEncargadoPorId(id);
      if (encargado) {
        res.status(200).send(encargado);
      } else if (encargado === null) {
        res.status(404).send({ message: 'Encargado no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el encargado');
    }
  }
  @POST()
  @before(requierePermiso('encargados', 'crear'))
  public async crearEncargado(req: Request, res: Response) {
    try {
      const { nombre, apellido, dpi, telefono, direccion } = req.body;
      const id = await this.encargadoService.crearEncargado({
        nombre,
        apellido,
        dpi,
        telefono,
        direccion,
      } as Encargado, obtenerInfoAutorBitacora(req));
      res.status(201).send({ id_encargado: id, message: 'Encargado creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('encargados', 'editar'))
  public async actualizarEncargado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre, apellido, dpi, telefono, direccion } = req.body;
      await this.encargadoService.actualizarEncargado(id, {
        nombre,
        apellido,
        dpi,
        telefono,
        direccion,
      } as Encargado, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Encargado actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('encargados', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoEncargado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.encargadoService.activarEncargado(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Encargado activado exitosamente' });
      } else {
        await this.encargadoService.desactivarEncargado(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Encargado desactivado exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del encargado') });
    }
  }
  @route('/:id/alumnos')
  @GET()
  @before(requierePermiso('encargados', 'gestionar-alumnos'))
  public async obtenerAlumnosDeEncargado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const alumnos = await this.encargadoService.obtenerAlumnosDeEncargado(id);
      res.status(200).send(alumnos);
    } catch (error) {
      res.status(500).send('Error al obtener los alumnos del encargado');
    }
  }
  @route('/reportes/contactos')
  @GET()
  @before(requierePermiso('encargados', 'reporte-contactos'))
  public async generarReporteEncargadosGrado(req: Request, res: Response) {
    try {
      const idGrado = parseInt(String(req.query.idGrado));
      const idGradoSeccion = req.query.idGradoSeccion ? parseInt(String(req.query.idGradoSeccion)) : null;
      const { doc, nombreArchivo } = await this.encargadosGradoReporte.generarReporte(
        idGrado,
        idGradoSeccion,
        fechaEmision(),
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
      doc.pipe(res);
      doc.end();
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
}
