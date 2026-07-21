import { createContainer, InjectionMode } from 'awilix';
import { scopePerRequest } from 'awilix-express';
import express = require('express');
import { asClass } from 'awilix';
import { UsuarioRepositoryMySQL } from './services/repositories/implements/mysql/usuario.repository.mysql';
import { UsuarioService } from './services/usuario.service';
import { AutenticacionService } from './services/autenticacion.service';
import { RolRepositoryMySQL } from './services/repositories/implements/mysql/rol.repository.mysql';
import { RolService } from './services/rol.service';
import { PermisoRepositoryMySQL } from './services/repositories/implements/mysql/permiso.repository.mysql';
import { PermisoService } from './services/permiso.service';
import { EmpleadoRepositoryMySQL } from './services/repositories/implements/mysql/empleado.repository.mysql';
import { EmpleadoService } from './services/empleado.service';

export default (app: express.Application) => {
  const container = createContainer({
    injectionMode: 'CLASSIC',
  });
  container.register({
    usuarioRepository: asClass(UsuarioRepositoryMySQL).scoped(),
    rolRepository: asClass(RolRepositoryMySQL).scoped(),
    permisoRepository: asClass(PermisoRepositoryMySQL).scoped(),
    empleadoRepository: asClass(EmpleadoRepositoryMySQL).scoped(),

    usuarioService: asClass(UsuarioService).scoped(),
    autenticacionService: asClass(AutenticacionService).scoped(),
    rolService: asClass(RolService).scoped(),
    permisoService: asClass(PermisoService).scoped(),
    empleadoService: asClass(EmpleadoService).scoped(),
  });

  app.use(scopePerRequest(container));
};
