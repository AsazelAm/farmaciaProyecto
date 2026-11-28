import { Request, Response } from 'express';
export declare class AlertasVencimientoControllers {
    /** GET /api/alertas-vencimiento/resumen */
    static readonly GetResumenC: (req: Request, res: Response) => Promise<any>;
    /** GET /api/alertas-vencimiento */
    static readonly GetAlertasC: (req: Request, res: Response) => Promise<any>;
}
