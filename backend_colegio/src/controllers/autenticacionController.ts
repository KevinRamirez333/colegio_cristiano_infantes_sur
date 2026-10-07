import { Request, Response } from 'express';
import { POST, before, route } from 'awilix-express';
import { AutenticacionServiceInterface } from '../services/interfaces/autenticacion.service.interface';
import { limitadorInicioSesion } from '../services/middlewares/limitadorInicioSesion.middleware';

export class AutenticacionController {
  constructor(private autenticacionService: AutenticacionServiceInterface) {}
  @route('/login')
  @POST()
  @before(limitadorInicioSesion)
  public async login(req: Request, res: Response) {
    try {
      const { nombre_usuario, password } = req.body;
      if (!nombre_usuario || !password) {
        res.status(400).send({ message: 'Usuario y contraseña son requeridos' });
        return;
      }
      const result = await this.autenticacionService.login(nombre_usuario, password);
      res.status(200).send(result);
    } catch {
      res.status(401).send({ message: 'Usuario o contraseña incorrectos.' });
    }
  }
}
