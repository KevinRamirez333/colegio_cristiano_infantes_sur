import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { CicloEscolarServiceInterface } from '../services/interfaces/cicloEscolar.service.interface';
import { CicloEscolar } from '../services/repositories/domain/cicloEscolar';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';

@route('/ciclo-escolar')
export class CicloEscolarController {
  constructor(private cicloEscolarService: CicloEscolarServiceInterface) {}
  // Decisión deliberada, no pendiente: sin permiso de módulo. Lo consultan ~25
  // módulos distintos (financieros, académicos y sus reportes) como catálogo de
  // referencia, casi siempre sin un gate de acción puntual específico. Enumerar cada
  // par [modulo, accion] real volvería esto una lista enorme y frágil de mantener
  // (se rompería cada vez que un módulo nuevo empiece a consultar este listado), y el
  // dato en sí no es sensible (año, descripción, fechas, estado). Solo exige estar
  // autenticado, igual que el resto de rutas. No incluye los ciclos anulados.
  @GET()
  public async obtenerCiclos(req: Request, res: Response) {
    try {
      const ciclos = await this.cicloEscolarService.obtenerCiclos();
      res.status(200).send(ciclos);
    } catch (error) {
      res.status(500).json({ message: 'Error al obtener los ciclos escolares' });
    }
  }
  // Solo para la pantalla de gestión del ciclo escolar: incluye los anulados. Ruta
  // literal antes de "/:id" para que Express no la confunda con un id.
  @route('/historico')
  @GET()
  @before(requierePermiso('Ciclo-Escolar', 'ver'))
  public async obtenerTodosCiclos(req: Request, res: Response) {
    try {
      const ciclos = await this.cicloEscolarService.obtenerTodosCiclos();
      res.status(200).send(ciclos);
    } catch (error) {
      res.status(500).json({ message: 'Error al obtener el histórico de ciclos escolares' });
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('Ciclo-Escolar', 'ver'))
  public async obtenerCicloPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const ciclo = await this.cicloEscolarService.obtenerCicloPorId(id);
      if (ciclo) {
        res.status(200).send(ciclo);
      } else if (ciclo === null) {
        res.status(404).json({ message: 'Ciclo escolar no encontrado' });
      }
    } catch (error) {
      res.status(500).json({ message: 'Error al obtener el ciclo escolar' });
    }
  }
  @POST()
  @before(requierePermiso('Ciclo-Escolar', 'crear'))
  public async crearCiclo(req: Request, res: Response) {
    try {
      const { anio, descripcion, fecha_inicio, fecha_fin } = req.body;
      const id = await this.cicloEscolarService.crearCiclo(
        {
          anio,
          descripcion,
          fecha_inicio,
          fecha_fin,
        } as CicloEscolar,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_ciclo: id, message: 'Ciclo escolar creado exitosamente' });
    } catch (error: any) {
      res.status(400).json({ message: mensajeSeguro(error, 'Error al crear el ciclo escolar') });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('Ciclo-Escolar', 'editar'))
  public async actualizarCiclo(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { anio, descripcion, fecha_inicio, fecha_fin, motivo } = req.body;
      await this.cicloEscolarService.actualizarCiclo(
        id,
        obtenerInfoAutorBitacora(req),
        { anio, descripcion, fecha_inicio, fecha_fin } as CicloEscolar,
        motivo,
      );
      res.status(200).send({ message: 'Ciclo escolar actualizado exitosamente' });
    } catch (error: any) {
      res.status(400).json({ message: mensajeSeguro(error, 'Error al actualizar el ciclo escolar') });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('Ciclo-Escolar', (req: Request) => (req.body.activo ? 'reabrir' : 'cerrar')))
  public async actualizarEstadoCiclo(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.cicloEscolarService.reabrirCiclo(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Ciclo escolar reabierto exitosamente' });
      } else {
        await this.cicloEscolarService.cerrarCiclo(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Ciclo escolar cerrado exitosamente' });
      }
    } catch (error: any) {
      res.status(400).json({ message: mensajeSeguro(error, 'Error al actualizar el estado del ciclo escolar') });
    }
  }
  // Anular es irreversible (un ciclo anulado no se reactiva) y solo aplica si el ciclo no
  // tiene información vigente; lo valida el servicio. Ruta propia (no /estado) porque
  // anular no es lo mismo que cerrar y tiene su propio permiso. Solo recibe el motivo: la
  // fecha y hora de la anulación las sella el servidor, no el cliente.
  @route('/:id/anular')
  @PATCH()
  @before(requierePermiso('Ciclo-Escolar', 'anular'))
  public async anularCiclo(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { motivo } = req.body;
      await this.cicloEscolarService.anularCiclo(id, obtenerInfoAutorBitacora(req), motivo);
      res.status(200).send({ message: 'Ciclo escolar anulado exitosamente' });
    } catch (error: any) {
      res.status(400).json({ message: mensajeSeguro(error, 'Error al anular el ciclo escolar') });
    }
  }
  @route('/:id/historial-anulacion')
  @GET()
  @before(requierePermiso('Ciclo-Escolar', 'ver'))
  public async obtenerHistorialAnulacion(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.cicloEscolarService.obtenerHistorialAnulacion(id);
      res.status(200).send(historial);
    } catch (error: any) {
      res.status(400).json({ message: mensajeSeguro(error, 'Error al obtener el historial de anulación') });
    }
  }
  @route('/:id/historial-fecha-fin')
  @GET()
  @before(requierePermiso('Ciclo-Escolar', 'ver'))
  public async obtenerHistorialFechaFin(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const historial = await this.cicloEscolarService.obtenerHistorialFechaFin(id);
      res.status(200).send(historial);
    } catch (error: any) {
      res.status(400).json({ message: mensajeSeguro(error, 'Error al obtener el historial de la fecha de fin') });
    }
  }
}
