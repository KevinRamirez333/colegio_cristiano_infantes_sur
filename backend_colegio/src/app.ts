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
