<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '@/services/api';
import logoColegio from '@/assets/logo_colegio.jpeg';
import sesionService from '@/services/sesion.service';
import permisosService from '@/services/permisos.service';
import AvisoError from '@/components/alertas/AvisoError.vue';

const nombre_usuario = ref('');
const password = ref('');
const showPassword = ref(false);
const loading = ref(false);
const error = ref('');

const router = useRouter();

const login = async () => {
  error.value = '';
  loading.value = true;

  try {
    const response = await api.post('/login', {
      nombre_usuario: nombre_usuario.value,
      password: password.value,
    });

    sessionStorage.setItem('token', response.data.token);

    const datosSesion = sesionService.obtenerDatosSesion();
    if (datosSesion) {
      const permisosResponse = await api.get(`/usuarios/${datosSesion.id_usuario}/permisos-efectivos`);
      permisosService.guardar(permisosResponse.data);
    }

    // Por ruta y no por nombre: navegar por el nombre 'menu' no ejecuta la redirección de la
    // ruta hija vacía y deja la pantalla en blanco.
    router.push('/menu');
  } catch (err: any) {
    // Solo el error 429 (límite de intentos) muestra el mensaje real: no da pistas sobre las
    // credenciales. Cualquier otro error se queda con el mensaje genérico a propósito.
    if (err.response?.status === 429) {
      error.value = err.response?.data?.message ?? 'Demasiados intentos fallidos. Intente más tarde.';
    } else {
      error.value = 'Usuario o contraseña incorrectos.';
    }
  } finally {
    loading.value = false;
  }
};

const   MostrarPassword = () => {
  showPassword.value = !showPassword.value;
};
</script>

<template>
  <main class="pagina-login bg-light">
    <div class="container-fluid p-0">
      <div class="row g-0 min-vh-100">
        <section
          class="col-lg-7 panel-marca d-flex flex-column align-items-center justify-content-center text-center text-white p-5"
          aria-label="Información del colegio"
        >
          <img :src="logoColegio" alt="Logo colegio" class="logo-colegio img-fluid mb-4" />

          <h1 class="titulo-marca fs-2 mb-2">Colegio Cristiano<br />Infantes del Sur</h1>
          <p class="subtitulo-sistema fw-semibold text-uppercase mb-0">
            Sistema Administrativo y Académico
          </p>

          <p class="descripcion-sistema text-white-50 mx-auto mt-3 mb-0">
            Plataforma integral para la gestión académica, financiera y administrativa de la
            institución educativa.
          </p>

          <div
            class="d-flex flex-wrap justify-content-center gap-2 mt-4 pt-2"
            aria-label="Módulos del sistema"
          >
            <span
              class="badge rounded-pill fw-medium bg-white bg-opacity-10 border border-white border-opacity-25 text-white px-3 py-2"
              >Gestión Académica</span
            >
            <span
              class="badge rounded-pill fw-medium bg-white bg-opacity-10 border border-white border-opacity-25 text-white px-3 py-2"
              >Módulo Financiero</span
            >
            <span
              class="badge rounded-pill fw-medium bg-white bg-opacity-10 border border-white border-opacity-25 text-white px-3 py-2"
              >Gestión de Personal</span
            >
            <span
              class="badge rounded-pill fw-medium bg-white bg-opacity-10 border border-white border-opacity-25 text-white px-3 py-2"
              >Librería</span
            >
            <span
              class="badge rounded-pill fw-medium bg-white bg-opacity-10 border border-white border-opacity-25 text-white px-3 py-2"
              >Reportería</span
            >
            <span
              class="badge rounded-pill fw-medium bg-white bg-opacity-10 border border-white border-opacity-25 text-white px-3 py-2"
              >Organización Escolar</span
            >
          </div>
        </section>

        <section
          class="col-lg-5 d-flex align-items-center justify-content-center p-4 p-lg-5"
          aria-label="Inicio de sesión"
        >
          <form class="card tarjeta-login border-0 shadow-sm w-100 p-4" @submit.prevent="login">
            <h2 class="titulo-login fs-4 mb-1">Iniciar sesión</h2>
            <p class="text-secondary small mb-4 pb-2">
              Ingrese sus credenciales para acceder al sistema.
            </p>

            <AvisoError :mensaje="error" variante="pagina" />

            <div class="mb-3">
              <label for="usuario" class="form-label etiqueta-login text-uppercase small fw-bold"
                >Usuario</label
              >
              <div class="input-group">
                <span class="input-group-text bg-white text-secondary">
                  <i class="bi bi-person" aria-hidden="true"></i>
                </span>
                <input
                  id="usuario"
                  v-model="nombre_usuario"
                  type="text"
                  class="form-control"
                  placeholder="Nombre de usuario"
                  autocomplete="username"
                />
              </div>
            </div>

            <div class="mb-2">
              <label for="password" class="form-label etiqueta-login text-uppercase small fw-bold"
                >Contraseña</label
              >
              <div class="input-group">
                <span class="input-group-text bg-white text-secondary">
                  <i class="bi bi-lock" aria-hidden="true"></i>
                </span>
                <input
                  id="password"
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  class="form-control"
                  placeholder="Ingrese su contraseña"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  @click="MostrarPassword"
                  :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                >
                  <i :class="showPassword ? 'bi bi-eye-slash' : 'bi bi-eye'" aria-hidden="true"></i>
                </button>
              </div>
              
            </div>

            <button
              class="btn boton-login text-white w-100 mt-4 py-2 fw-semibold"
              type="submit"
              :disabled="loading"
            >
              {{ loading ? 'Ingresando...' : 'INGRESAR AL SISTEMA' }}
            </button>

            <p class="text-secondary text-center small mt-4 mb-0">
              © 2026 Colegio Cristiano Infantes del Sur· Todos los derechos reservados
            </p>
          </form>
        </section>
      </div>
    </div>
  </main>
</template>

<style scoped>
.pagina-login {
  --azul: #1b3a6b;
  --azul-2: #254e94;
  --dorado-2: #e8b830;
  font-family:
    'Source Sans 3',
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
}

.panel-marca {
  background: linear-gradient(160deg, var(--azul) 0%, var(--azul-2) 60%, #1a4a8a 100%);
}

.logo-colegio {
  max-height: 40vh;
}

.titulo-marca,
.titulo-login {
  font-family: Merriweather, Georgia, serif;
}

.titulo-login {
  color: var(--azul);
}

.subtitulo-sistema {
  color: var(--dorado-2);
}

.descripcion-sistema {
  max-width: 340px;
}

.tarjeta-login {
  max-width: 400px;
}

.etiqueta-login {
  color: var(--azul);
}

.form-control:focus {
  border-color: var(--azul-2);
  box-shadow: 0 0 0 0.25rem rgba(37, 78, 148, 0.12);
}

.enlace-olvido {
  color: var(--azul-2);
  text-decoration: none;
}

.enlace-olvido:hover {
  text-decoration: underline;
}

.boton-login {
  background: linear-gradient(135deg, var(--azul) 0%, var(--azul-2) 100%);
  border: 0;
}
</style>
