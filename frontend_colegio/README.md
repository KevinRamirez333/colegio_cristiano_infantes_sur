# Frontend - Sistema Administrativo y Académico del Colegio Cristiano Infantes del Sur

Aplicación web del sistema, desarrollada con Vue 3, TypeScript, Vite y Bootstrap. Consume la API del backend para gestionar el personal, los alumnos, los pagos, las calificaciones y los reportes del colegio.

## Requisitos previos

- Node.js 22.18 o superior (incluye npm).
- El backend en ejecución. Su instalación se describe en el README de `backend_colegio`.

## 1. Instalar las dependencias

Desde la carpeta `frontend_colegio`:

```bash
npm install
```

## 2. Configurar las variables de entorno

La aplicación lee la dirección del backend del archivo `.env`, ubicado en la raíz de `frontend_colegio`:

```env
VITE_API_URL=http://localhost:3000
```

| Variable | Descripción |
| -------- | ----------- |
| `VITE_API_URL` | Dirección donde se ejecuta el backend. |

Si el backend se ejecuta en otro puerto o servidor, este valor debe actualizarse. Al cambiarlo es necesario reiniciar la aplicación.

## Comandos

### Ejecución local (desarrollo)

```bash
npm run dev
```

La aplicación queda disponible en `http://localhost:5173`. Los cambios en el código se reflejan automáticamente en el navegador.

Para iniciar sesión se utiliza el usuario `admin` con la contraseña `Admin.Colegio2026`, creados por el script de base de datos descrito en el README del backend.

### Compilación y ejecución del build (producción)

```bash
npm run build
npm run preview
```

- `npm run build` verifica los tipos de TypeScript y genera la versión optimizada en la carpeta `dist`.
- `npm run preview` sirve esa versión compilada de forma local, en `http://localhost:4173`, para comprobarla antes de publicarla. Requiere haber ejecutado antes `npm run build`.

### Otros comandos

| Comando | Descripción |
| ------- | ----------- |
| `npm run type-check` | Verifica los tipos de TypeScript sin generar el build. |
| `npm run build-only` | Genera el build sin verificar los tipos. |
| `npm test` | Ejecuta las pruebas automatizadas. |
| `npm run format` | Da formato al código de `src` con Prettier. |

## Orden de ejecución

1. Crear la base de datos con el script `bd_proyecto_colegio.sql`.
2. Iniciar el backend (`npm run dev` en `backend_colegio`).
3. Iniciar el frontend (`npm run dev` en `frontend_colegio`).
4. Abrir `http://localhost:5173` en el navegador.
