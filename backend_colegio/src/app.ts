process.env.NODE_ENV = process.env.NODE_ENV || 'configuration';
process.env.APP_ENV = process.env.APP_ENV || 'configuration';

import dotenv = require('dotenv');
import cors from 'cors';
dotenv.config({
  path: `${__dirname}/../config/${process.env.APP_ENV}.env`,
});

import express = require('express');
import { loadControllers } from 'awilix-express';
import loadContainer from './container';
import { verificarToken } from './services/middlewares/autenticacion.middleware';

const app = express();

// Detrás de un proxy (ej. Render) la IP real del cliente llega en la cabecera
// X-Forwarded-For, no en la conexión directa. Sin esto, req.ip sería siempre la IP del
// proxy y el limitador de login (ver autenticacionController.ts) bloquearía a todos los
// usuarios por igual en vez de solo al que falla. El "1" limita la confianza a un solo
// proxy (evita que alguien falsifique su IP agregando saltos falsos a la cabecera).
app.set('trust proxy', 1);

app.use(cors());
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
