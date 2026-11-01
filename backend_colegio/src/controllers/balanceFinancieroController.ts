import { Request, Response } from 'express';
import { GET, before, route } from 'awilix-express';
import { requierePermiso } from '../services/middlewares/autorizacion.middleware';
import { BalanceFinancieroReporte } from '../services/reportes/reportesFinancieros/balanceFinanciero/balanceFinanciero.reporte';
import { fechaEmision } from '../common/utils/fechaEmision';
import { responderError } from '../common/errores/responderError';

@route('/finanzas')
export class BalanceFinancieroController {
  constructor(private balanceFinancieroReporte: BalanceFinancieroReporte) {}

  @route('/reportes/balance-financiero')
  @GET()
  @before(requierePermiso('Balance-Financiero', 'Reporte'))
  public async generarReporte(req: Request, res: Response) {
    try {
      const { fechaInicio, fechaFin, idCiclo } = req.query;
      const { doc, nombreArchivo } = await this.balanceFinancieroReporte.generarReporte(
        String(fechaInicio),
        String(fechaFin),
        Number(idCiclo),
        fechaEmision(),
      );

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);

      doc.pipe(res);
      doc.end();
    } catch (error) {
      responderError(res, error, 'Ocurrió un error inesperado');
    }
  }
}
