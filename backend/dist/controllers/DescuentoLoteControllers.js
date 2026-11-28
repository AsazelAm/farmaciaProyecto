"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DescuentoLoteControllers = void 0;
const DescuentoLoteModels_1 = __importDefault(require("../Models/DescuentoLoteModels"));
const errors_1 = require("../Utils/errors");
/** Respuesta homogénea para errores de dominio del módulo de descuentos. */
function responderError(res, error, contexto) {
    if (error instanceof errors_1.AppError) {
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
class DescuentoLoteControllers {
    /** GET /api/DescuentoLote/GetLotes — lotes FEFO con su descuento (si existe). */
    static GetLotesC = async (req, res) => {
        try {
            const filtros = {
                busqueda: req.query.busqueda,
                vencimientoDesde: req.query.vencimientoDesde,
                vencimientoHasta: req.query.vencimientoHasta,
                nivelVencimiento: req.query.nivelVencimiento,
                nivelAlerta: req.query.nivelAlerta,
                estadoDescuento: req.query.estadoDescuento,
                pagina: req.query.pagina ? Number(req.query.pagina) : undefined,
                porPagina: req.query.porPagina ? Number(req.query.porPagina) : undefined,
            };
            const data = await DescuentoLoteModels_1.default.listar(filtros);
            return res.status(200).json(data);
        }
        catch (error) {
            return responderError(res, error, 'listar lotes con descuento');
        }
    };
    /** GET /api/DescuentoLote/Vigente/:idLote — usado por el POS al elegir un lote. */
    static GetVigenteC = async (req, res) => {
        try {
            const descuento = await DescuentoLoteModels_1.default.obtenerVigente(Number(req.params.idLote));
            return res.status(200).json({ vigente: descuento !== null, descuento });
        }
        catch (error) {
            return responderError(res, error, 'consultar el descuento vigente');
        }
    };
    /** POST /api/DescuentoLote/Vigentes — lote de descuentos vigentes para el carrito. */
    static GetVigentesC = async (req, res) => {
        try {
            const idsLote = Array.isArray(req.body?.idsLote) ? req.body.idsLote : [];
            const mapa = await DescuentoLoteModels_1.default.obtenerVigentesPorLotes(idsLote);
            return res.status(200).json({ descuentos: Array.from(mapa.values()) });
        }
        catch (error) {
            return responderError(res, error, 'consultar descuentos vigentes');
        }
    };
    /** POST /api/DescuentoLote/Apply — crear/actualizar uno o varios lotes. */
    static ApplyC = async (req, res) => {
        try {
            const descuentos = Array.isArray(req.body?.descuentos)
                ? req.body.descuentos
                : [];
            const cantidad = await DescuentoLoteModels_1.default.upsertMultiple(descuentos);
            return res.status(200).json({
                message: `Descuento aplicado a ${cantidad} lote(s) correctamente.`,
                cantidad,
            });
        }
        catch (error) {
            return responderError(res, error, 'aplicar descuentos');
        }
    };
    /** PATCH /api/DescuentoLote/Desactivar — activar o desactivar sin borrar. */
    static DesactivarC = async (req, res) => {
        try {
            const idsLote = Array.isArray(req.body?.idsLote) ? req.body.idsLote : [];
            const activo = req.body?.activo === true || req.body?.activo === 1;
            const cantidad = await DescuentoLoteModels_1.default.setActivo(idsLote, activo);
            return res.status(200).json({
                message: `${cantidad} descuento(s) ${activo ? 'activados' : 'desactivados'} correctamente.`,
                cantidad,
            });
        }
        catch (error) {
            return responderError(res, error, 'cambiar el estado de los descuentos');
        }
    };
    /** DELETE /api/DescuentoLote/Eliminar — limpiar la campaña de los lotes. */
    static EliminarC = async (req, res) => {
        try {
            const idsLote = Array.isArray(req.body?.idsLote) ? req.body.idsLote : [];
            const cantidad = await DescuentoLoteModels_1.default.eliminar(idsLote);
            return res.status(200).json({
                message: `${cantidad} descuento(s) eliminados correctamente.`,
                cantidad,
            });
        }
        catch (error) {
            return responderError(res, error, 'eliminar descuentos');
        }
    };
}
exports.DescuentoLoteControllers = DescuentoLoteControllers;
//# sourceMappingURL=DescuentoLoteControllers.js.map