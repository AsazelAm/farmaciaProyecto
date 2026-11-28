"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const auth_1 = require("../Middleware/auth");
const validation_1 = require("../Middleware/validation");
const AlertasVencimientoControllers_1 = require("../controllers/AlertasVencimientoControllers");
const VencimientoService_1 = require("../Services/VencimientoService");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/resumen', [(0, express_validator_1.query)('limite').optional().isInt({ min: 1, max: 100 }).toInt()], validation_1.handleInputErrors, AlertasVencimientoControllers_1.AlertasVencimientoControllers.GetResumenC);
router.get('/', [
    (0, express_validator_1.query)('nivel').optional().isIn(VencimientoService_1.NIVELES_ALERTA_VENCIMIENTO).withMessage('Nivel de alerta no válido.'),
    (0, express_validator_1.query)('busqueda').optional().isString().isLength({ max: 150 }),
    (0, express_validator_1.query)('pagina').optional().isInt({ min: 1 }).toInt(),
    (0, express_validator_1.query)('porPagina').optional().isInt({ min: 1, max: 500 }).toInt(),
], validation_1.handleInputErrors, AlertasVencimientoControllers_1.AlertasVencimientoControllers.GetAlertasC);
exports.default = router;
//# sourceMappingURL=AlertasVencimientoRoutes.js.map