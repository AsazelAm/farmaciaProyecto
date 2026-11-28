"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const auth_1 = require("../Middleware/auth");
const validation_1 = require("../Middleware/validation");
const LoteControllers_1 = require("../controllers/LoteControllers");
const VencimientoService_1 = require("../Services/VencimientoService");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
// ── GET: lista todos los lotes (soporta filtros y paginación por query) ─────
router.get('/GetLote', [
    (0, express_validator_1.query)('nivelAlerta').optional().isIn(VencimientoService_1.NIVELES_ALERTA_VENCIMIENTO).withMessage('Nivel de alerta no válido.'),
    (0, express_validator_1.query)('pagina').optional().isInt({ min: 1 }).toInt(),
    (0, express_validator_1.query)('porPagina').optional().isInt({ min: 1, max: 500 }).toInt(),
], validation_1.handleInputErrors, LoteControllers_1.LoteControllers.GetLotesC);
// ── GET: detalle de un lote específico ───────────────────────────────────────
router.get('/GetLote/:idLote', LoteControllers_1.LoteControllers.GetLoteByIdC);
exports.default = router;
//# sourceMappingURL=LoteRoutes.js.map