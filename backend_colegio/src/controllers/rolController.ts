import { GET, PATCH, POST, PUT, route } from 'awilix-express';
import { RolService } from '../services/rol.service';
import { Rol } from '../services/repositories/domain/rol';
@route('/roles')
export class RolController {
  constructor(private rolService: RolService) {}
  @GET()
  public async obtenerTodosRoles(req: any, res: any) {
    try {
      const roles = await this.rolService.obtenerTodosRoles();
      res.status(200).send(roles);
    } catch (error) {
      res.status(500).send('Error al obtener los roles');
    }
  }
  @route('/:id')
  @GET()
  public async obtenerRolPorId(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const rol = await this.rolService.obtenerRolPorId(id);
      res.status(200).send(rol);
    } catch (error) {
      res.status(500).send('Error al obtener el rol');
    }
  }
  @POST()
  public async crearRol(req: any, res: any) {
    try {
      const rol = req.body;
      const id = await this.rolService.crearRol(rol);
      res.status(201).send({ id });
    } catch (error) {
      res.status(500).send('Error al crear el rol');
    }
  }
  @route('/:id')
  @PATCH()
  public async actualizarRol(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const {nombre,descripcion} = req.body;
      await this.rolService.actualizarRol(id, {nombre,descripcion} as Rol);
      res.status(200).send('Rol actualizado correctamente');
    } catch (error) {
        console.log(error);
      res.status(500).send('Error al actualizar el rol');
    }
  }
  @route('/desactivar/:id')
  @PATCH()
  public async desactivarRol(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      await this.rolService.desactivarRol(id);
      res.status(200).send('Rol desactivado correctamente');
    } catch (error) {
      res.status(500).send('Error al desactivar el rol');
    }
  }
  @route('/activar/:id')
  @PATCH()
  public async activarRol(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      await this.rolService.activarRol(id);
      res.status(200).send('Rol activado correctamente');
    } catch (error) {
      res.status(500).send('Error al activar el rol');
    }
  }
  @route('/:id/permisos')
  @GET()
  public async obtenerPermisosDeRol(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const permisos = await this.rolService.obtenerPermisosDeRol(id);
      res.status(200).send(permisos);
    } catch (error) {
      res.status(500).send('Error al obtener los permisos del rol');
    }
  }
  @route('/:id/permisos')
  @PUT()
  public async asignarPermisosARol(req: any, res: any) {
    try {
      const id = parseInt(req.params.id);
      const { idsPermiso } = req.body;
      await this.rolService.asignarPermisos(id, idsPermiso);
      res.status(200).send('Permisos asignados correctamente al rol');
    } catch (error) {
      res.status(500).send('Error al asignar los permisos al rol');
    }
  }
}
