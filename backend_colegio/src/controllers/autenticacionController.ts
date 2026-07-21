import { GET, POST, route } from 'awilix-express';
import { AutenticacionServiceInterface } from '../services/interfaces/autenticacion.service.interface';

export class AutenticacionController {
  constructor(private autenticacionService: AutenticacionServiceInterface) {}
  @route('/login')
  @POST()
  public async login(req: any, res: any) {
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
