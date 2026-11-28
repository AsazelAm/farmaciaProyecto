import { Request, Response } from 'express';
import DataDescuentoLote, {
    type EstadoDescuentoFiltro,
    type IDescuentoLoteFiltros,
    type IDescuentoLoteInput,
    type NivelVencimiento,
} from '../Models/DescuentoLoteModels';
import { AppError } from '../Utils/errors';

/** Respuesta homogénea para errores de dominio del módulo de descuentos. */
function responderError(res: Response, error: unknown, contexto: string) {
    if (error instanceof AppError) {
        return res.status(error.status).json({
            status: 'error',
            code: error.code,
            message: error.message,
        });
    }
    console.error(contexto, error);
    return res.status(500).json({
        status: 'error',
        code: 'INTERNAL_ERROR',
        message: `Error interno al ${contexto.toLowerCase()}.`,
    });
}

export class DescuentoLoteControllers {
    /** GET /api/DescuentoLote/GetLotes — lotes FEFO con su descuento (si existe). */
    static readonly GetLotesC = async (req: Request, res: Response): Promise<any> => {
        try {
            const filtros: IDescuentoLoteFiltros = {
                busqueda: req.query.busqueda as string | undefined,
                vencimientoDesde: req.query.vencimientoDesde as string | undefined,
                vencimientoHasta: req.query.vencimientoHasta as string | undefined,
                nivelVencimiento: req.query.nivelVencimiento as NivelVencimiento | undefined,
                nivelAlerta: req.query.nivelAlerta as string | undefined,
                estadoDescuento: req.query.estadoDescuento as EstadoDescuentoFiltro | undefined,
                pagina: req.query.pagina ? Number(req.query.pagina) : undefined,
                porPagina: req.query.porPagina ? Number(req.query.porPagina) : undefined,
            };
            const data = await DataDescuentoLote.listar(filtros);
            return res.status(200).json(data);
        } catch (error) {
            return responderError(res, error, 'listar lotes con descuento');
        }
    };

    /** GET /api/DescuentoLote/Vigente/:idLote — usado por el POS al elegir un lote. */
    static readonly GetVigenteC = async (req: Request, res: Response): Promise<any> => {
        try {
            const descuento = await DataDescuentoLote.obtenerVigente(Number(req.params.idLote));
            return res.status(200).json({ vigente: descuento !== null, descuento });
        } catch (error) {
            return responderError(res, error, 'consultar el descuento vigente');
        }
    };

    /** POST /api/DescuentoLote/Vigentes — lote de descuentos vigentes para el carrito. */
    static readonly GetVigentesC = async (req: Request, res: Response): Promise<any> => {
        try {
            const idsLote: number[] = Array.isArray(req.body?.idsLote) ? req.body.idsLote : [];
            const mapa = await DataDescuentoLote.obtenerVigentesPorLotes(idsLote);
            return res.status(200).json({ descuentos: Array.from(mapa.values()) });
        } catch (error) {
            return responderError(res, error, 'consultar descuentos vigentes');
        }
    };

    /** POST /api/DescuentoLote/Apply — crear/actualizar uno o varios lotes. */
    static readonly ApplyC = async (req: Request, res: Response): Promise<any> => {
        try {
            const descuentos: IDescuentoLoteInput[] = Array.isArray(req.body?.descuentos)
                ? req.body.descuentos
                : [];
            const cantidad = await DataDescuentoLote.upsertMultiple(descuentos);
            return res.status(200).json({
                message: `Descuento aplicado a ${cantidad} lote(s) correctamente.`,
                cantidad,
            });
        } catch (error) {
            return responderError(res, error, 'aplicar descuentos');
        }
    };

    /** PATCH /api/DescuentoLote/Desactivar — activar o desactivar sin borrar. */
    static readonly DesactivarC = async (req: Request, res: Response): Promise<any> => {
        try {
            const idsLote: number[] = Array.isArray(req.body?.idsLote) ? req.body.idsLote : [];
            const activo = req.body?.activo === true || req.body?.activo === 1;
            const cantidad = await DataDescuentoLote.setActivo(idsLote, activo);
            return res.status(200).json({
                message: `${cantidad} descuento(s) ${activo ? 'activados' : 'desactivados'} correctamente.`,
                cantidad,
            });
        } catch (error) {
            return responderError(res, error, 'cambiar el estado de los descuentos');
        }
    };

    /** DELETE /api/DescuentoLote/Eliminar — limpiar la campaña de los lotes. */
    static readonly EliminarC = async (req: Request, res: Response): Promise<any> => {
        try {
            const idsLote: number[] = Array.isArray(req.body?.idsLote) ? req.body.idsLote : [];
            const cantidad = await DataDescuentoLote.eliminar(idsLote);
            return res.status(200).json({
                message: `${cantidad} descuento(s) eliminados correctamente.`,
                cantidad,
            });
        } catch (error) {
            return responderError(res, error, 'eliminar descuentos');
        }
    };
}
