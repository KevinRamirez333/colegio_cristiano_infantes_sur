import { onUnmounted, ref, watch } from 'vue';

// Espera tras la última tecla antes de consultar: evita una petición por cada letra.
const MILISEGUNDOS_ESPERA_BUSQUEDA = 400;

interface OpcionesListadoPaginado<Respuesta> {
  // Pide la página al backend con los filtros actuales (quien lo usa arma los params).
  consultar: (pagina: number) => Promise<Respuesta>;
  // Guarda en la pantalla lo que llegó (registros, total, totales de las tarjetas…).
  alRecibir: (respuesta: Respuesta) => void;
  mensajeError: string;
  // Filtro de texto: espera 400 ms desde la última tecla antes de consultar.
  filtroTexto: () => string;
  // Selects y fechas: consultan al instante. Cualquier cambio vuelve a la página 1.
  filtrosInmediatos: () => unknown[];
}

// Lógica común de los listados que paginan en el servidor (bitácora, pagos de mensualidad…),
// pensada para usarse junto con TablaListadoServidor.vue. No dibuja nada: solo lleva la
// página actual, el estado de carga y el manejo de respuestas fuera de orden.
export function crearListadoPaginado<Respuesta>(opciones: OpcionesListadoPaginado<Respuesta>) {
  const paginaActual = ref(1);
  const cargando = ref(false);
  const error = ref('');

  // Si la persona cambia filtros rápido, pueden terminar varias peticiones fuera de orden;
  // solo la última pedida puede escribir el resultado en pantalla.
  let ultimaPeticion = 0;

  async function cargar() {
    const numeroPeticion = ++ultimaPeticion;
    cargando.value = true;
    error.value = '';

    try {
      const respuesta = await opciones.consultar(paginaActual.value);
      if (numeroPeticion !== ultimaPeticion) return;
      opciones.alRecibir(respuesta);
    } catch (err: any) {
      if (numeroPeticion !== ultimaPeticion) return;
      error.value = err.response?.data?.message ?? opciones.mensajeError;
    } finally {
      if (numeroPeticion === ultimaPeticion) {
        cargando.value = false;
      }
    }
  }

  function aplicarFiltros() {
    paginaActual.value = 1;
    cargar();
  }

  function cambiarPagina(pagina: number) {
    paginaActual.value = pagina;
    cargar();
  }

  let temporizadorBusqueda: ReturnType<typeof setTimeout> | undefined;

  watch(opciones.filtroTexto, () => {
    clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = setTimeout(aplicarFiltros, MILISEGUNDOS_ESPERA_BUSQUEDA);
  });

  watch(opciones.filtrosInmediatos, aplicarFiltros);

  onUnmounted(() => {
    clearTimeout(temporizadorBusqueda);
  });

  return { paginaActual, cargando, error, cargar, aplicarFiltros, cambiarPagina };
}
