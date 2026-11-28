import { Router } from 'express';
import { query } from 'express-validator';
import { authenticate } from '../Middleware/auth';
import { handleInputErrors } from '../Middleware/validation';
import { LoteControllers } from '../controllers/LoteControllers';
import { NIVELES_ALERTA_VENCIMIENTO } from '../Services/VencimientoService';

const router = Router();

router.use(authenticate);

// ── GET: lista todos los lotes (soporta filtros y paginación por query) ─────
router.get('/GetLote',
    [
        query('nivelAlerta').optional().isIn(NIVELES_ALERTA_VENCIMIENTO).withMessage('Nivel de alerta no válido.'),
        query('pagina').optional().isInt({ min: 1 }).toInt(),
        query('porPagina').optional().isInt({ min: 1, max: 500 }).toInt(),
    ],
    handleInputErrors,
    LoteControllers.GetLotesC,
);

// ── GET: detalle de un lote específico ───────────────────────────────────────
router.get('/GetLote/:idLote',
    LoteControllers.GetLoteByIdC
);

export default router;
