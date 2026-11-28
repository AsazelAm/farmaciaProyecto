import { Request, Response } from 'express';
import DataAlertasVencimiento, { type IFiltrosAlertasVencimiento } from '../Models/AlertasVencimientoModels';
import { AppError } from '../Utils/errors';

function responderError(res: Response, error: unknown, contexto: string) {
    if (error instanceof AppError) {
        return res.status(error.status).json({
            status: 'error', code: error.code, message: error.message,
        });
    }
    console.error(contexto, error);
    return res.status(500).json({ status: 'error', code: 'INTERNAL_ERROR', message: `Error interno al ${contexto}.` });
}

export class AlertasVencimientoControllers {
    /** GET /api/alertas-vencimiento/resumen */
    static readonly GetResumenC = async (req: Request, res: Response): Promise<any> => {
        try {
            const limite = req.query.limite ? Number(req.query.limite) : 10;
            return res.status(200).json(await DataAlertasVencimiento.resumen(limite));
        } catch (error) {
            return responderError(res, error, 'obtener el resumen de vencimientos');
        }
    };

    /** GET /api/alertas-vencimiento */
    static readonly GetAlertasC = async (req: Request, res: Response): Promise<any> => {
        try {
            const filtros: IFiltrosAlertasVencimiento = {
                nivel: req.query.nivel as IFiltrosAlertasVencimiento['nivel'],
                busqueda: typeof req.query.busqueda === 'string' ? req.query.busqueda : undefined,
                pagina: req.query.pagina ? Number(req.query.pagina) : undefined,
                porPagina: req.query.porPagina ? Number(req.query.porPagina) : undefined,
            };
            return res.status(200).json(await DataAlertasVencimiento.listar(filtros));
        } catch (error) {
            return responderError(res, error, 'listar las alertas de vencimiento');
        }
    };
}
