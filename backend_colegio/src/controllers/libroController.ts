import { Request, Response } from 'express';
import { GET, PATCH, POST, PUT, before, route } from 'awilix-express';
import { LibroServiceInterface } from '../services/interfaces/libro.service.interface';
import { Libro } from '../services/repositories/domain/libro';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { fechaEmision } from '../common/utils/fechaEmision';
import { InventarioLibrosReporte } from '../services/reportes/reportesAdministrativos/reportesLibros/inventarioLibros/inventarioLibros.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/libros')
export class LibroController {
  constructor(
    private libroService: LibroServiceInterface,
    private inventarioLibrosReporte: InventarioLibrosReporte,
  ) {}
  // La usa la gestión de libros y el registro de pago de libros: basta con cualquiera
  // de esos dos permisos.
  @GET()
  @before(requierePermiso(['libros', 'ver'], ['Pago-Libros', 'crear']))
  public async obtenerLibros(req: Request, res: Response) {
    try {
      const libros = await this.libroService.obtenerLibros();
      res.status(200).send(libros);
    } catch (error) {
      res.status(500).send('Error al obtener los libros');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('libros', 'ver'))
  public async obtenerLibroPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const libro = await this.libroService.obtenerLibroPorId(id);
      if (libro) {
        res.status(200).send(libro);
      } else if (libro === null) {
        res.status(404).send({ message: 'Libro no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el libro');
    }
  }
  @POST()
  @before(requierePermiso('libros', 'crear'))
  public async crearLibro(req: Request, res: Response) {
    try {
      const { nombre, descripcion, monto, existencias, id_editorial } = req.body;
      const id = await this.libroService.crearLibro(
        { nombre, descripcion, monto, existencias, id_editorial } as Libro,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_libro: id, message: 'Libro creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('libros', 'editar'))
  public async actualizarLibro(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre, descripcion, monto, id_editorial, motivo } = req.body;
      await this.libroService.actualizarLibro(
        id,
        { nombre, descripcion, monto, id_editorial } as Libro,
        obtenerInfoAutorBitacora(req),
        motivo ?? null,
      );
      res.status(200).send({ message: 'Libro actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/movimiento')
  @PATCH()
  @before(requierePermiso('libros', 'editar'))
  public async registrarMovimiento(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { tipo_movimiento, cantidad, motivo } = req.body;
      await this.libroService.registrarMovimiento(
        id,
        tipo_movimiento,
        Number(cantidad),
        obtenerInfoAutorBitacora(req),
        motivo,
      );
      res.status(200).send({ message: 'Movimiento de existencias registrado exitosamente' });
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al registrar el movimiento de existencias') });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('libros', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoLibro(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo } = req.body;
      if (activo) {
        await this.libroService.activarLibro(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Libro activado exitosamente' });
      } else {
        await this.libroService.desactivarLibro(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Libro desactivado exitosamente' });
      }
    } catch (error) {
      res.status(500).send('Error al actualizar el estado del libro');
    }
  }
  @route('/:id/grados')
  @GET()
  @before(requierePermiso('libros', 'gestionar-grados'))
  public async obtenerGradosDeLibro(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const grados = await this.libroService.obtenerGradosDeLibro(id);
      res.status(200).send(grados);
    } catch (error) {
      res.status(500).send('Error al obtener los grados del libro');
    }
  }
  @route('/:id/grados/:idGrado')
  @PUT()
  @before(requierePermiso('libros', 'gestionar-grados'))
  public async asignarGradoALibro(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idGrado = parseInt(String(req.params.idGrado));
      await this.libroService.asignarGradoALibro(id, idGrado, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Grado asignado correctamente al libro' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/grados/:idGrado/estado')
  @PATCH()
  @before(requierePermiso('libros', 'gestionar-grados'))
  public async desactivarGradoDeLibro(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const idGrado = parseInt(String(req.params.idGrado));
      await this.libroService.desactivarGradoDeLibro(id, idGrado, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Grado desactivado correctamente del libro' });
    } catch (error) {
      res.status(500).send('Error al desactivar el grado del libro');
    }
  }
  @route('/:id/historial')
  @GET()
  @before(requierePermiso('libros', 'ver'))
  public async obtenerHistorialPrecio(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.libroService.obtenerHistorialPrecio(id);
      res.status(200).send(historial);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener el historial del libro' });
    }
  }
  @route('/reportes/inventario')
  @GET()
  @before(requierePermiso('libros', 'reporte-inventario'))
  public async generarReporteInventario(req: Request, res: Response) {
    try {
      const { doc, nombreArchivo } = await this.inventarioLibrosReporte.generarReporte(fechaEmision());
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
