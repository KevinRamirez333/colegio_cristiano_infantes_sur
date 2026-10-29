import { Request, Response } from 'express';
import { GET, PATCH, POST, before, route } from 'awilix-express';
import { EmpleadoServiceInterface } from '../services/interfaces/empleado.service.interface';
import { Empleado } from '../services/repositories/domain/empleado';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { PersonalReporte } from '../services/reportes/reportesAdministrativos/reportesPersonal/personal/personal.reporte';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';
import { obtenerInfoAutorBitacora } from '../common/utils/bitacora/obtenerInfoAutorBitacora';
import { fechaEmision } from '../common/utils/fechaEmision';

@route('/empleados')
export class EmpleadoController {
  constructor(
    private empleadoService: EmpleadoServiceInterface,
    private personalReporte: PersonalReporte,
  ) {}
  @GET()
  @before(requierePermiso('empleados', 'ver'))
  public async obtenerEmpleados(req: Request, res: Response) {
    try {
      const empleados = await this.empleadoService.obtenerEmpleados();
      res.status(200).send(empleados);
    } catch (error) {
      res.status(500).send('Error al obtener los empleados');
    }
  }
  // Ruta literal antes de "/:id" para que Express no la confunda con un id.
  // La usan los combos de empleado de adelantos, entrega-documentos y usuarios: basta con
  // tener permiso de "ver" en cualquiera de esas pantallas, no hace falta el de empleados.
  @route('/selector')
  @GET()
  @before(requierePermiso(['adelantos', 'ver'], ['entrega-documentos', 'ver'], ['usuarios', 'ver']))
  public async obtenerEmpleadosSelector(req: Request, res: Response) {
    try {
      const empleados = await this.empleadoService.obtenerEmpleadosSelector();
      res.status(200).send(empleados);
    } catch (error) {
      res.status(500).send('Error al obtener los empleados');
    }
  }
  @route('/:id')
  @GET()
  @before(requierePermiso('empleados', 'ver'))
  public async obtenerEmpleadoPorId(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const empleado = await this.empleadoService.obtenerEmpleadoPorId(id);
      if (empleado) {
        res.status(200).send(empleado);
      } else if (empleado === null) {
        res.status(404).send({ message: 'Empleado no encontrado' });
      }
    } catch (error) {
      res.status(500).send('Error al obtener el empleado');
    }
  }
  @POST()
  @before(requierePermiso('empleados', 'crear'))
  public async crearEmpleado(req: Request, res: Response) {
    try {
      const {
        id_tipo,
        id_cargo,
        nombre,
        apellido,
        dpi,
        nit,
        direccion,
        telefono,
        fecha_ingreso,
        salario_base,
      } = req.body;
      const id = await this.empleadoService.crearEmpleado(
        {
          id_tipo,
          id_cargo,
          nombre,
          apellido,
          dpi,
          nit,
          direccion,
          telefono,
          fecha_ingreso,
          salario_base,
        } as Empleado,
        obtenerInfoAutorBitacora(req),
      );
      res.status(201).send({ id_empleado: id, message: 'Empleado creado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id')
  @PATCH()
  @before(requierePermiso('empleados', 'editar'))
  public async actualizarEmpleado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const {
        id_tipo,
        id_cargo,
        nombre,
        apellido,
        dpi,
        nit,
        direccion,
        telefono,
        fecha_ingreso,
        salario_base,
        motivo_bitacora,
      } = req.body;
      await this.empleadoService.actualizarEmpleado(
        id,
        {
          id_tipo,
          id_cargo,
          nombre,
          apellido,
          dpi,
          nit,
          direccion,
          telefono,
          fecha_ingreso,
          salario_base,
        } as Empleado,
        obtenerInfoAutorBitacora(req),
        motivo_bitacora,
      );
      res.status(200).send({ message: 'Empleado actualizado exitosamente' });
    } catch (error) {
      const err = error as Error;
      res.status(500).send({ message: mensajeSeguro(err) });
    }
  }
  @route('/:id/estado')
  @PATCH()
  @before(requierePermiso('empleados', (req: Request) => (req.body.activo ? 'activar' : 'desactivar')))
  public async actualizarEstadoEmpleado(req: Request, res: Response) {
    try {
      const id = parseInt(String(req.params.id));
      const { activo, motivo } = req.body;
      if (activo) {
        await this.empleadoService.activarEmpleado(id, obtenerInfoAutorBitacora(req));
        res.status(200).send({ message: 'Empleado activado exitosamente' });
      } else {
        await this.empleadoService.desactivarEmpleado(id, obtenerInfoAutorBitacora(req), motivo);
        res.status(200).send({ message: 'Empleado desactivado exitosamente' });
      }
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al actualizar el estado del empleado') });
    }
  }

  @route('/reportes/colaboradores')
  @GET()
  @before(requierePermiso('empleados', 'reporte-colaboradores'))
  public async generarReportePersonal(req: Request, res: Response) {
    try {
      const criterio = req.query.criterio === 'tipo_empleado' ? 'tipo_empleado' : 'cargo';
      const idCargo = req.query.idCargo ? parseInt(String(req.query.idCargo)) : null;
      const idTipo = req.query.idTipo ? parseInt(String(req.query.idTipo)) : null;
      const { doc, nombreArchivo } = await this.personalReporte.generarReporte(
        { criterio, idCargo, idTipo },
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
