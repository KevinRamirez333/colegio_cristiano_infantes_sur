import { Request, Response } from 'express';
import { GET, PATCH, POST, PUT, before, route } from 'awilix-express';
import { PaqueteServiceInterface } from '../services/interfaces/paquete.service.interface';
import { Paquete } from '../services/repositories/domain/paquete';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { CatalogoPaquetesReporte } from '../services/reportes/reportesAdministrativos/reportesPaquetes/catalogoPaquetes/catalogoPaquetes.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
import { fechaEmision } from '../common/utils/fechaEmision';

@route('/paquetes')
export class PaqueteController {
  constructor(
    private paqueteService: PaqueteServiceInterface,
    private catalogoPaquetesReporte: CatalogoPaquetesReporte,
  ) {}
  // La usa la gestión de paquetes y el registro de pago de libros: basta con
  // cualquiera de esos dos permisos.
  @GET()
  @before(requierePermiso(['paquetes', 'ver'], ['Pago-Libros', 'crear']))
  public async obtenerPaquetes(req: Request, res: Response) {
    try {
      const paquetes = await this.paqueteService.obtenerPaquetes();
      res.status(200).send(paquetes);
    } catch (error) {
      res.status(500).send('Error al obtener los paquetes');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('paquetes', 'ver'))
  public async obtenerPaquetePorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const paquete = await this.paqueteService.obtenerPaquetePorId(id);
      if (paquete) {
        res.status(200).send(paquete);
      } else if (paquete === null) {
        res.status(404).send({ message: 'Paquete no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el paquete');
    }
  }
  @POST()
  @before(requierePermiso('paquetes', 'crear'))
  public async crearPaquete(req: Request, res: Response) {
    try {
      const { id_grado, nombre, descripcion } = req.body;
      const id = await this.paqueteService.crearPaquete(
        { id_grado, nombre, descripcion } as Paquete,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_paquete: id, message: 'Paquete creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('paquetes', 'editar'))
  public async actualizarPaquete(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { id_grado, nombre, descripcion } = req.body;
      await this.paqueteService.actualizarPaquete(
        id,
        { id_grado, nombre, descripcion } as Paquete,
        obtenerInfoAutorBitacora(req),
      );
      res.status(200).send({ message: 'Paquete actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('paquetes', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoPaquete(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.paqueteService.activarPaquete(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Paquete activado exitosamente' });
      } else {
        await this.paqueteService.desactivarPaquete(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Paquete desactivado exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del paquete') });
    }
  }
  @route('/:id/libros')
  @GET()
  @before(requierePermiso('paquetes', 'gestionar-libros'))
  public async obtenerLibrosDePaquete(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const libros = await this.paqueteService.obtenerLibrosDePaquete(id);
      res.status(200).send(libros);
    } catch (error) {
      res.status(500).send('Error al obtener los libros del paquete');
    }
  }
  @route('/:id/libros/:idLibro')
  @PUT()
  @before(requierePermiso('paquetes', 'gestionar-libros'))
  public async asignarLibroAPaquete(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idLibro = parseInt(String(req.params.idLibro));
      await this.paqueteService.asignarLibroAPaquete(id, idLibro, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Libro asignado correctamente al paquete' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/libros/:idLibro/estado')
  @PATCH()
  @before(requierePermiso('paquetes', 'gestionar-libros'))
  public async desactivarLibroDePaquete(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idLibro = parseInt(String(req.params.idLibro));
      await this.paqueteService.desactivarLibroDePaquete(id, idLibro, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Libro desactivado correctamente del paquete' });
    } catch (error) {
      res.status(500).send({ message: mensajeSeguro(error, 'Error al desactivar el libro del paquete') });
    }
  }
  @route('/reportes/catalogo')
  @GET()
  @before(requierePermiso('paquetes', 'reporte-catalogo'))
  public async generarReporteCatalogo(req: Request, res: Response) {
    try {
      const { doc, nombreArchivo } = await this.catalogoPaquetesReporte.generarReporte(fechaEmision());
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
