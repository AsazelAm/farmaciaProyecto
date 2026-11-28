import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authenticate } from '../Middleware/auth';
import { requireRoles } from '../Middleware/roles';
import { handleInputErrors } from '../Middleware/validation';
import { DescuentoLoteControllers } from '../controllers/DescuentoLoteControllers';
import { NIVELES_ALERTA_VENCIMIENTO } from '../Services/VencimientoService';

const router = Router();

router.use(authenticate);

const idLoteParam = param('idLote')
    .isInt({ min: 1 })
    .withMessage('idLote debe ser un entero positivo.')
    .toInt();

const idsLoteBody = body('idsLote')
    .isArray({ min: 1, max: 200 })
    .withMessage('idsLote debe ser un arreglo de entre 1 y 200 ids.')
    .custom((value: unknown[]) => value.every((id) => Number.isInteger(Number(id)) && Number(id) > 0))
    .withMessage('Todos los ids de lote deben ser enteros positivos.');

// ── Lectura ─────────────────────────────────────────────────────────────────
router.get('/GetLotes',
    [
        query('busqueda').optional().isString().isLength({ max: 150 }),
        query('vencimientoDesde').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('vencimientoDesde debe ser YYYY-MM-DD.'),
        query('vencimientoHasta').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('vencimientoHasta debe ser YYYY-MM-DD.'),
        query('nivelVencimiento').optional().isIn(['critico', 'proximo', 'normal']).withMessage('Nivel de vencimiento no válido.'),
        query('nivelAlerta').optional().isIn(NIVELES_ALERTA_VENCIMIENTO).withMessage('Nivel de alerta no válido.'),
        query('estadoDescuento').optional().isIn(['todos', 'con', 'sin', 'vigente', 'inactivo']).withMessage('Estado de descuento no válido.'),
        query('pagina').optional().isInt({ min: 1 }).toInt(),
        query('porPagina').optional().isInt({ min: 1, max: 500 }).toInt(),
    ],
    handleInputErrors,
    DescuentoLoteControllers.GetLotesC,
);

router.get('/Vigente/:idLote',
    [idLoteParam],
    handleInputErrors,
    DescuentoLoteControllers.GetVigenteC,
);

router.post('/Vigentes',
    [idsLoteBody],
    handleInputErrors,
    DescuentoLoteControllers.GetVigentesC,
);

// ── Escritura: solo perfiles con permiso de gestión ─────────────────────────
router.post('/Apply',
    requireRoles('Admin', 'EncargadoInventario'),
    [
        body('descuentos')
            .isArray({ min: 1, max: 200 })
            .withMessage('descuentos debe ser un arreglo de entre 1 y 200 elementos.'),
        body('descuentos.*.idLote').isInt({ min: 1 }).withMessage('idLote no válido.').toInt(),
        body('descuentos.*.tipoDescuento').isIn(['porcentaje', 'monto']).withMessage('tipoDescuento no válido.'),
        body('descuentos.*.valor').isFloat({ min: 0 }).withMessage('valor debe ser mayor o igual a 0.').toFloat(),
        body('descuentos.*.activo').isBoolean().withMessage('activo debe ser booleano.').toBoolean(),
        body('descuentos.*.confirmarCritico').optional().isBoolean().withMessage('confirmarCritico debe ser booleano.').toBoolean(),
        body('descuentos.*.motivo').optional({ nullable: true }).isString().isLength({ max: 150 }).withMessage('motivo supera 150 caracteres.'),
        // Acepta tanto ISO 8601 como el formato datetime-local del navegador.
        body('descuentos.*.fechaInicio').optional({ nullable: true })
            .matches(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/)
            .withMessage('fechaInicio no válida (YYYY-MM-DD[THH:MM]).'),
        body('descuentos.*.fechaFin').optional({ nullable: true })
            .matches(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/)
            .withMessage('fechaFin no válida (YYYY-MM-DD[THH:MM]).'),
    ],
    handleInputErrors,
    DescuentoLoteControllers.ApplyC,
);

router.patch('/Desactivar',
    requireRoles('Admin', 'EncargadoInventario'),
    [idsLoteBody, body('activo').isBoolean().withMessage('activo debe ser booleano.').toBoolean()],
    handleInputErrors,
    DescuentoLoteControllers.DesactivarC,
);

router.delete('/Eliminar',
    requireRoles('Admin', 'EncargadoInventario'),
    [idsLoteBody],
    handleInputErrors,
    DescuentoLoteControllers.EliminarC,
);

export default router;
