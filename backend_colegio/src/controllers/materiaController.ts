import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { MateriaServiceInterface } from '../services/interfaces/materia.service.interface';
import { Materia } from '../services/repositories/domain/materia';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { MateriasDisponiblesReporte } from '../services/reportes/reportesAcademicos/reportesMateriasDisponibles/materiasDisponibles/materiasDisponibles.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
import { fechaEmision } from '../common/utils/fechaEmision';

@route('/materias')
export class MateriaController {
  constructor(
    private materiaService: MateriaServiceInterface,
    private materiasDisponiblesReporte: MateriasDisponiblesReporte,
  ) {}
  @GET()
  @before(requierePermiso('materias', 'ver'))
  public async obtenerMaterias(req: Request, res: Response) {
    try {
      const materias = await this.materiaService.obtenerMaterias();
      res.status(200).send(materias);
    } catch (error) {
      res.status(500).send('Error al obtener las materias');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id.
  // La usan el modal de vinculación materia-grado y el de asignación a catedráticos:
  // basta con tener cualquiera de esas dos acciones, no hace falta el permiso de materias.
  @route('/selector')
  @GET()
  @before(requierePermiso(['materias', 'ver'], ['grados', 'gestionar-materias'], ['asignaciones-docente', 'crear']))
  public async obtenerMateriasSelector(req: Request, res: Response) {
    try {
      const materias = await this.materiaService.obtenerMateriasSelector();
      res.status(200).send(materias);
    } catch (error) {
      res.status(500).send('Error al obtener las materias');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('materias', 'ver'))
  public async obtenerMateriaPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const materia = await this.materiaService.obtenerMateriaPorId(id);
      if (materia) {
        res.status(200).send(materia);
      } else if (materia === null) {
        res.status(404).send({ message: 'Materia no encontrada' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener la materia');
    }
  }
  @POST()
  @before(requierePermiso('materias', 'crear'))
  public async crearMateria(req: Request, res: Response) {
    try {
      const { nombre } = req.body;
      const id = await this.materiaService.crearMateria({ nombre } as Materia, obtenerInfoAutorBitacora(req));
      res.status(201).send({ id_materia: id, message: 'Materia creada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('materias', 'editar'))
  public async actualizarMateria(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { nombre } = req.body;
      await this.materiaService.actualizarMateria(id, { nombre } as Materia, obtenerInfoAutorBitacora(req));
      res.status(200).send({ message: 'Materia actualizada exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(400).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('materias', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoMateria(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.materiaService.activarMateria(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Materia activada exitosamente' });
      } else {
        await this.materiaService.desactivarMateria(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Materia desactivada exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado de la materia') });
    }
  }

  @route('/reportes/disponibles')
  @GET()
  @before(requierePermiso('materias', 'reporte-disponibles'))
  public async generarReporteMateriasDisponibles(req: Request, res: Response) {
    try {
      const idGrado = req.query.idGrado ? parseInt(String(req.query.idGrado)) : null;
      const { doc, nombreArchivo } = await this.materiasDisponiblesReporte.generarReporte(
        idGrado,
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
