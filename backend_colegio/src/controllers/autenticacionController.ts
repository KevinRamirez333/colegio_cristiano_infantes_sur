import { Request, Response } from 'express';
import { POST, before, route } from 'awilix-express';
import { AutenticacionServiceInterface } from '../services/interfaces/autenticacion.service.interface';
import { logger } from '../logs/logger';
import { limitadorInicioSesion } from '../services/middlewares/limitadorInicioSesion.middleware';
import { validarCuerpo } from '../services/middlewares/validacion.middleware';
import { validacionLogin } from '../common/validaciones/usuario.validacion';

export class AutenticacionController {
  constructor(private autenticacionService: AutenticacionServiceInterface) {}
  @route('/login')
  @POST()
  @before([limitadorInicioSesion, validarCuerpo(validacionLogin)])
  public async login(req: Request, res: Response) {
    try {
      const { nombre_usuario, password } = req.body;
      if (!nombre_usuario || !password) {
        res.status(400).send({ message: 'Usuario y contraseña son requeridos' });
        return;
      }
      const result = await this.autenticacionService.login(nombre_usuario, password);
      res.status(200).send(result);
    } catch (error) {
      // logger.warn escribe un log de nivel "advertencia" con los datos del intento y un resumen.
      logger.warn(
        {
          evento: 'FALLO_LOGIN',
          usuario: String(req.body?.nombre_usuario ?? '').slice(0, 50),
          ip: req.ip,
          motivo: error instanceof Error ? error.message : 'desconocido',
        },
        'Intento de inicio de sesión fallido',
      );
      res.status(401).send({ message: 'Usuario o contraseña incorrectos.' });
    }
  }
}
