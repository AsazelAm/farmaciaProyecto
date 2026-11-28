"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_validator_1 = require("express-validator");
const auth_1 = require("../Middleware/auth");
const roles_1 = require("../Middleware/roles");
const validation_1 = require("../Middleware/validation");
const DescuentoLoteControllers_1 = require("../controllers/DescuentoLoteControllers");
const VencimientoService_1 = require("../Services/VencimientoService");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
const idLoteParam = (0, express_validator_1.param)('idLote')
    .isInt({ min: 1 })
    .withMessage('idLote debe ser un entero positivo.')
    .toInt();
const idsLoteBody = (0, express_validator_1.body)('idsLote')
    .isArray({ min: 1, max: 200 })
    .withMessage('idsLote debe ser un arreglo de entre 1 y 200 ids.')
    .custom((value) => value.every((id) => Number.isInteger(Number(id)) && Number(id) > 0))
    .withMessage('Todos los ids de lote deben ser enteros positivos.');
// ── Lectura ─────────────────────────────────────────────────────────────────
router.get('/GetLotes', [
    (0, express_validator_1.query)('busqueda').optional().isString().isLength({ max: 150 }),
    (0, express_validator_1.query)('vencimientoDesde').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('vencimientoDesde debe ser YYYY-MM-DD.'),
    (0, express_validator_1.query)('vencimientoHasta').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('vencimientoHasta debe ser YYYY-MM-DD.'),
    (0, express_validator_1.query)('nivelVencimiento').optional().isIn(['critico', 'proximo', 'normal']).withMessage('Nivel de vencimiento no válido.'),
    (0, express_validator_1.query)('nivelAlerta').optional().isIn(VencimientoService_1.NIVELES_ALERTA_VENCIMIENTO).withMessage('Nivel de alerta no válido.'),
    (0, express_validator_1.query)('estadoDescuento').optional().isIn(['todos', 'con', 'sin', 'vigente', 'inactivo']).withMessage('Estado de descuento no válido.'),
    (0, express_validator_1.query)('pagina').optional().isInt({ min: 1 }).toInt(),
    (0, express_validator_1.query)('porPagina').optional().isInt({ min: 1, max: 500 }).toInt(),
], validation_1.handleInputErrors, DescuentoLoteControllers_1.DescuentoLoteControllers.GetLotesC);
router.get('/Vigente/:idLote', [idLoteParam], validation_1.handleInputErrors, DescuentoLoteControllers_1.DescuentoLoteControllers.GetVigenteC);
router.post('/Vigentes', [idsLoteBody], validation_1.handleInputErrors, DescuentoLoteControllers_1.DescuentoLoteControllers.GetVigentesC);
// ── Escritura: solo perfiles con permiso de gestión ─────────────────────────
router.post('/Apply', (0, roles_1.requireRoles)('Admin', 'EncargadoInventario'), [
    (0, express_validator_1.body)('descuentos')
        .isArray({ min: 1, max: 200 })
        .withMessage('descuentos debe ser un arreglo de entre 1 y 200 elementos.'),
    (0, express_validator_1.body)('descuentos.*.idLote').isInt({ min: 1 }).withMessage('idLote no válido.').toInt(),
    (0, express_validator_1.body)('descuentos.*.tipoDescuento').isIn(['porcentaje', 'monto']).withMessage('tipoDescuento no válido.'),
    (0, express_validator_1.body)('descuentos.*.valor').isFloat({ min: 0 }).withMessage('valor debe ser mayor o igual a 0.').toFloat(),
    (0, express_validator_1.body)('descuentos.*.activo').isBoolean().withMessage('activo debe ser booleano.').toBoolean(),
    (0, express_validator_1.body)('descuentos.*.confirmarCritico').optional().isBoolean().withMessage('confirmarCritico debe ser booleano.').toBoolean(),
    (0, express_validator_1.body)('descuentos.*.motivo').optional({ nullable: true }).isString().isLength({ max: 150 }).withMessage('motivo supera 150 caracteres.'),
    // Acepta tanto ISO 8601 como el formato datetime-local del navegador.
    (0, express_validator_1.body)('descuentos.*.fechaInicio').optional({ nullable: true })
        .matches(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/)
        .withMessage('fechaInicio no válida (YYYY-MM-DD[THH:MM]).'),
    (0, express_validator_1.body)('descuentos.*.fechaFin').optional({ nullable: true })
        .matches(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/)
        .withMessage('fechaFin no válida (YYYY-MM-DD[THH:MM]).'),
], validation_1.handleInputErrors, DescuentoLoteControllers_1.DescuentoLoteControllers.ApplyC);
router.patch('/Desactivar', (0, roles_1.requireRoles)('Admin', 'EncargadoInventario'), [idsLoteBody, (0, express_validator_1.body)('activo').isBoolean().withMessage('activo debe ser booleano.').toBoolean()], validation_1.handleInputErrors, DescuentoLoteControllers_1.DescuentoLoteControllers.DesactivarC);
router.delete('/Eliminar', (0, roles_1.requireRoles)('Admin', 'EncargadoInventario'), [idsLoteBody], validation_1.handleInputErrors, DescuentoLoteControllers_1.DescuentoLoteControllers.EliminarC);
exports.default = router;
//# sourceMappingURL=DescuentoLoteRoutes.js.map