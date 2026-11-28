import { Router } from 'express';
import { query } from 'express-validator';
import { authenticate } from '../Middleware/auth';
import { handleInputErrors } from '../Middleware/validation';
import { AlertasVencimientoControllers } from '../controllers/AlertasVencimientoControllers';
import { NIVELES_ALERTA_VENCIMIENTO } from '../Services/VencimientoService';

const router = Router();

router.use(authenticate);

router.get('/resumen',
    [query('limite').optional().isInt({ min: 1, max: 100 }).toInt()],
    handleInputErrors,
    AlertasVencimientoControllers.GetResumenC,
);

router.get('/',
    [
        query('nivel').optional().isIn(NIVELES_ALERTA_VENCIMIENTO).withMessage('Nivel de alerta no válido.'),
        query('busqueda').optional().isString().isLength({ max: 150 }),
        query('pagina').optional().isInt({ min: 1 }).toInt(),
        query('porPagina').optional().isInt({ min: 1, max: 500 }).toInt(),
    ],
    handleInputErrors,
    AlertasVencimientoControllers.GetAlertasC,
);

export default router;
