import permisosService from './permisos.service';

export interface DatosSesion {
  id_usuario: number;
  id_empleado: number | null;
  usuario: string;
  rol: string | null;
  nombre_empleado: string | null;
  apellido_empleado: string | null;
}

// Un JWT tiene 3 partes separadas por puntos: encabezado.datos.firma
// Aquí solo se extraen los datos (usuario, rol, etc.); no se valida la firma
// (validar la firma es responsabilidad del backend, no del navegador).
function decodificarToken(token: string): DatosSesion | null {
  try {
    const datosCodificados = token.split('.')[1]; // la parte de en medio del token
    if (!datosCodificados) {
      return null;
    }
    // Esos datos vienen en "base64url": una variante de base64 que cambia "+"
    // por "-" y "/" por "_" para poder ir dentro de una URL sin problemas.
    // Antes de decodificar hay que devolver esos caracteres a su forma normal.
    const datosBase64 = datosCodificados.replace(/-/g, '+').replace(/_/g, '/');
    // atob() decodifica base64, pero trata cada caracter como un byte suelto
    // (no entiende tildes ni "ñ"). Por eso cada caracter se pasa a su código
    // hexadecimal y se vuelve a decodificar con decodeURIComponent, que sí
    // arma bien los caracteres especiales.
    const datosJson = decodeURIComponent(
      atob(datosBase64)
        .split('')
        .map((caracter) => '%' + caracter.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    return JSON.parse(datosJson) as DatosSesion;
  } catch {
    return null;
  }
}

class SessionService {
  private timeout: number | undefined;

  obtenerDatosSesion(): DatosSesion | null {
    const token = sessionStorage.getItem('token');
    return token ? decodificarToken(token) : null;
  }

  iniciarSesion() {
    this.registrarEventos();
    this.reiniciarTemporizador();
  }

  private registrarEventos() {
    window.addEventListener('mousemove', this.reiniciarTemporizador);
    window.addEventListener('keydown', this.reiniciarTemporizador);
    window.addEventListener('click', this.reiniciarTemporizador);
    window.addEventListener('scroll', this.reiniciarTemporizador);
  }

  private reiniciarTemporizador = () => {
    clearTimeout(this.timeout);

    this.timeout = window.setTimeout(
      () => {
        this.cerrarSesion();
      },
      15 * 60 * 1000,
    );
  };

  cerrarSesion() {
    sessionStorage.removeItem('token');
    permisosService.limpiar();
    window.location.href = '/';
  }
}

export default new SessionService();