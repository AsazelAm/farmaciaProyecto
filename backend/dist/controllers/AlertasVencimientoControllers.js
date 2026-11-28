"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertasVencimientoControllers = void 0;
const AlertasVencimientoModels_1 = __importDefault(require("../Models/AlertasVencimientoModels"));
const errors_1 = require("../Utils/errors");
function responderError(res, error, contexto) {
    if (error instanceof errors_1.AppError) {
        return res.status(error.status).json({
            status: 'error', code: error.code, message: error.message,
        });
    }
    console.error(contexto, error);
    return res.status(500).json({ status: 'error', code: 'INTERNAL_ERROR', message: `Error interno al ${contexto}.` });
}
class AlertasVencimientoControllers {
    /** GET /api/alertas-vencimiento/resumen */
    static GetResumenC = async (req, res) => {
        try {
            const limite = req.query.limite ? Number(req.query.limite) : 10;
            return res.status(200).json(await AlertasVencimientoModels_1.default.resumen(limite));
        }
        catch (error) {
            return responderError(res, error, 'obtener el resumen de vencimientos');
        }
    };
    /** GET /api/alertas-vencimiento */
    static GetAlertasC = async (req, res) => {
        try {
            const filtros = {
                nivel: req.query.nivel,
                busqueda: typeof req.query.busqueda === 'string' ? req.query.busqueda : undefined,
                pagina: req.query.pagina ? Number(req.query.pagina) : undefined,
                porPagina: req.query.porPagina ? Number(req.query.porPagina) : undefined,
            };
            return res.status(200).json(await AlertasVencimientoModels_1.default.listar(filtros));
        }
        catch (error) {
            return responderError(res, error, 'listar las alertas de vencimiento');
        }
    };
}
exports.AlertasVencimientoControllers = AlertasVencimientoControllers;
//# sourceMappingURL=AlertasVencimientoControllers.js.map