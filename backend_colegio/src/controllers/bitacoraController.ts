import { Request, Response } from 'express';
import { GET, before, route } from 'awilix-express';
import { BitacoraServiceInterface } from '../services/interfaces/bitacora.service.interface';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { mensajeSeguro } from '../common/utils/mensajeSeguro';

@route('/bitacora')
export class BitacoraController {
  constructor(private bitacoraService: BitacoraServiceInterface) {}

  @GET()
  @before(requierePermiso('bitacora', 'ver'))
  public async obtenerBitacora(req: Request, res: Response) {
    try {
      const { proceso, accion, texto, fecha_desde, fecha_hasta, pagina, por_pagina } = req.query;
      const resultado = await this.bitacoraService.obtenerBitacora({
        proceso: proceso ? String(proceso) : undefined,
        accion: accion ? String(accion) : undefined,
        texto: texto ? String(texto) : undefined,
        fecha_desde: fecha_desde ? String(fecha_desde) : undefined,
        fecha_hasta: fecha_hasta ? String(fecha_hasta) : undefined,
        pagina: pagina ? parseInt(String(pagina)) : undefined,
        por_pagina: por_pagina ? parseInt(String(por_pagina)) : undefined,
      });
      res.status(200).send(resultado);
    } catch (error) {
      res.status(400).send({ message: mensajeSeguro(error, 'Error al obtener la bitácora') });
    }
  }
  @route('/procesos')
  @GET()
  @before(requierePermiso('bitacora', 'ver'))
  public async obtenerProcesos(req: Request, res: Response) {
    try {
      const procesos = await this.bitacoraService.obtenerProcesos();
      res.status(200).send(procesos);
    } catch (error) {
      res.status(500).send({ message: 'Error al obtener los procesos de la bitácora' });
    }
  }
}
