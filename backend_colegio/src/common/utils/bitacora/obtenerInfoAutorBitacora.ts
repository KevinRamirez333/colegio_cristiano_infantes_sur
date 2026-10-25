import { Request } from 'express';
// Carga la extensión del Request de Express (agrega req.usuario); solo tipos, no genera código.
import type {} from '../../types/peticionAutenticada';
import type { InfoAutorBitacora } from '../../../services/repositories/domain/bitacora';
import { describirDispositivo } from './describirDispositivo';

// Datos de auditoría de la petición actual. Todo sale del servidor (token y cabeceras),
// nunca del body. `trust proxy` ya está activo en app.ts, así que req.ip es la IP real.
export function obtenerInfoAutorBitacora(req: Request): InfoAutorBitacora {
  return {
    id_usuario: req.usuario!.id_usuario,
    direccion_ip: req.ip ? req.ip.replace(/^::ffff:/, '') : null,
    dispositivo: describirDispositivo(req.get('user-agent')),
  };
}
