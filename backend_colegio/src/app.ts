process.env.NODE_ENV = process.env.NODE_ENV || 'configuration';
process.env.APP_ENV = process.env.APP_ENV || 'configuration';

import dotenv = require('dotenv');
import cors from 'cors';
import helmet from 'helmet';
dotenv.config({
  path: `${__dirname}/../config/${process.env.APP_ENV}.env`,
});

import express = require('express');
import { loadControllers } from 'awilix-express';
import loadContainer from './container';
import { verificarToken } from './services/middlewares/autenticacion.middleware';
import { limitadorGeneral } from './services/middlewares/limitadorGeneral.middleware';

const app = express();

// Detrás de un proxy (ej. Render) la IP real del cliente llega en la cabecera
// X-Forwarded-For, no en la conexión directa. Sin esto, req.ip sería siempre la IP del
// proxy y el limitador de login (ver autenticacionController.ts) bloquearía a todos los
// usuarios por igual en vez de solo al que falla. El "1" limita la confianza a un solo
// proxy (evita que alguien falsifique su IP agregando saltos falsos a la cabecera).
app.set('trust proxy', 1);

// Cabeceras de seguridad HTTP (R-13). helmet también quita la cabecera X-Powered-By,
// que revelaba que el servidor usa Express.
app.use(helmet());

// Límite general de solicitudes por IP para toda la API (R-14).
app.use(limitadorGeneral);

// Solo los orígenes de la lista pueden llamar a la API desde un navegador (R-04).
// CORS_ORIGENES: lista separada por comas (ej. la URL del frontend en Vercel). Si no se
// define, solo se permite el servidor de desarrollo local de Vite.
const origenesPermitidos = (process.env.CORS_ORIGENES ?? 'http://localhost:5173')
  .split(',')
  .map((origen) => origen.trim())
  .filter(Boolean);

app.use(cors({ origin: origenesPermitidos }));
app.use(express.json());
loadContainer(app);

const rutasPublicas = ['/login'];

app.use((req, res, next) => {
  if (rutasPublicas.includes(req.path)) {
    next();
    return;
  }
  verificarToken(req, res, next);
});

const isCompiled = __dirname.includes('dist');
const extension = isCompiled ? 'js' : 'ts';

app.use(loadControllers(`controllers/*.${extension}`, { cwd: __dirname }));

export { app };
