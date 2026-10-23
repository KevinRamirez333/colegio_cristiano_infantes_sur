import { afterEach, describe, expect, it } from 'vitest';
import permisosService from '@/services/permisos.service';

describe('Permisos del usuario: el sistema recuerda qué puede hacer quien inició sesión', () => {
  afterEach(() => {
    permisosService.limpiar();
  });

  it('reconoce que el usuario puede realizar una acción para la que tiene permiso', () => {
    permisosService.guardar([{ modulo: 'alumnos', accion: 'crear' }]);

    expect(permisosService.puede('alumnos', 'crear')).toBe(true);
  });

  it('reconoce que el usuario no puede realizar una acción para la que no tiene permiso', () => {
    permisosService.guardar([{ modulo: 'alumnos', accion: 'ver' }]);

    expect(permisosService.puede('alumnos', 'crear')).toBe(false);
    expect(permisosService.puede('inscripciones', 'ver')).toBe(false);
  });

  it('no distingue mayúsculas, minúsculas ni espacios sobrantes al comparar permisos', () => {
    permisosService.guardar([{ modulo: ' Alumnos ', accion: 'VER' }]);

    expect(permisosService.puede('alumnos', 'ver')).toBe(true);
  });

  it('permite entrar a un módulo si el usuario tiene al menos un permiso de ese módulo', () => {
    permisosService.guardar([{ modulo: 'calificaciones', accion: 'registrar' }]);

    expect(permisosService.puedeModulo('calificaciones')).toBe(true);
    expect(permisosService.puedeModulo('alumnos')).toBe(false);
  });

  it('olvida todos los permisos cuando se cierra la sesión', () => {
    permisosService.guardar([{ modulo: 'alumnos', accion: 'ver' }]);

    permisosService.limpiar();

    expect(permisosService.puede('alumnos', 'ver')).toBe(false);
    expect(permisosService.puedeModulo('alumnos')).toBe(false);
  });
});
