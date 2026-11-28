import { Request, Response } from 'express';
export declare class DescuentoLoteControllers {
    /** GET /api/DescuentoLote/GetLotes — lotes FEFO con su descuento (si existe). */
    static readonly GetLotesC: (req: Request, res: Response) => Promise<any>;
    /** GET /api/DescuentoLote/Vigente/:idLote — usado por el POS al elegir un lote. */
    static readonly GetVigenteC: (req: Request, res: Response) => Promise<any>;
    /** POST /api/DescuentoLote/Vigentes — lote de descuentos vigentes para el carrito. */
    static readonly GetVigentesC: (req: Request, res: Response) => Promise<any>;
    /** POST /api/DescuentoLote/Apply — crear/actualizar uno o varios lotes. */
    static readonly ApplyC: (req: Request, res: Response) => Promise<any>;
    /** PATCH /api/DescuentoLote/Desactivar — activar o desactivar sin borrar. */
    static readonly DesactivarC: (req: Request, res: Response) => Promise<any>;
    /** DELETE /api/DescuentoLote/Eliminar — limpiar la campaña de los lotes. */
    static readonly EliminarC: (req: Request, res: Response) => Promise<any>;
}
