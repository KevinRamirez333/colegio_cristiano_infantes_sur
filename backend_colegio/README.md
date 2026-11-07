# Backend - Sistema Administrativo y Académico del Colegio Cristiano Infantes del Sur

API REST del sistema, desarrollada con Node.js, Express y TypeScript. Utiliza MySQL como base de datos, autenticación con JWT y generación de reportes en PDF.

## Requisitos previos

- Node.js 22 o superior (incluye npm).
- MySQL 8.0 o superior.
- MySQL Workbench u otra herramienta para ejecutar el script de la base de datos.

## 1. Crear la base de datos

El script `bd_proyecto_colegio.sql`, ubicado en la raíz del proyecto, crea la base de datos `colegio` con todas sus tablas, los permisos del sistema y un usuario administrador.

1. Abrir el script desde una conexión activa de MySQL (por ejemplo, desde MySQL Workbench).
2. Ejecutar el script completo.

Al finalizar queda disponible el siguiente usuario para iniciar sesión:

| Usuario | Contraseña          |
| ------- | ------------------- |
| `admin` | `Admin.Colegio2026` |

Se recomienda cambiar la contraseña después del primer ingreso.

## 2. Instalar las dependencias

Desde la carpeta `backend_colegio`:

```bash
npm install
```

## 3. Configurar las variables de entorno

El sistema lee su configuración del archivo `config/configuration.env`. Este archivo no se incluye en el repositorio, por lo que debe crearse con el siguiente contenido, ajustando los valores a la instalación local:

```env
db_mysql_host=localhost
db_mysql_user=root
db_mysql_password=su_contraseña_de_mysql
db_mysql_database=colegio
db_mysql_port=3306

JWT_SECRET=una_clave_larga_y_aleatoria
JWT_EXPIRES=3600
LOG_PRETTY=true

CORS_ORIGENES=
```

| Variable | Descripción |
| -------- | ----------- |
| `db_mysql_host`, `db_mysql_port` | Servidor y puerto de MySQL. |
| `db_mysql_user`, `db_mysql_password` | Credenciales de acceso a MySQL. |
| `db_mysql_database` | Nombre de la base de datos (`colegio`). |
| `JWT_SECRET` | Clave con la que se firman los tokens de sesión. |
| `JWT_EXPIRES` | Duración del token, en segundos. |
| `LOG_PRETTY` | Con `true` los registros se muestran en un formato legible en la consola. |
| `CORS_ORIGENES` | Direcciones del frontend permitidas, separadas por coma. Si se deja vacía se permite `http://localhost:5173`. |
| `PORT` (opcional) | Puerto del servidor. Por defecto es `3000`. |
| `LIMITE_SOLICITUDES_POR_MINUTO` (opcional) | Tope de solicitudes por minuto por usuario. Por defecto es `300`. |
| `SESION_CACHE_SEGUNDOS` (opcional) | Segundos que se conservan en memoria la cuenta y los permisos de un usuario. Por defecto es `60`. |

## Comandos

### Ejecución local (desarrollo)

```bash
npm run dev
```

El servidor se reinicia automáticamente al guardar cambios en el código y queda disponible en `http://localhost:3000`.

### Compilación y ejecución del build (producción)

```bash
npm run build
npm start
```

- `npm run build` compila el código TypeScript a la carpeta `dist` y copia los recursos estáticos, como el logo de los reportes PDF.
- `npm start` ejecuta la versión compilada (`dist/server.js`). Requiere haber ejecutado antes `npm run build`.

### Pruebas automatizadas

```bash
npm test
```

## Estructura general

| Carpeta | Contenido |
| ------- | --------- |
| `src` | Código fuente de la API. |
| `config` | Archivo de variables de entorno. |
| `scripts` | Scripts auxiliares del build. |
| `test` | Pruebas automatizadas. |
| `dist` | Resultado de la compilación (se genera con `npm run build`). |
