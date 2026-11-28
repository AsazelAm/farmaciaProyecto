export type NivelAlertaVencimiento = 'vencido' | 'critico' | 'alerta_descuento' | 'preventivo' | 'normal';
export interface IAlertaVencimiento {
    nivel: NivelAlertaVencimiento;
    diasRestantes: number | null;
    etiqueta: string;
    puedeVenderse: boolean;
    elegibleParaDescuento: boolean;
    advertencia: string;
}
export declare const NIVELES_ALERTA_VENCIMIENTO: NivelAlertaVencimiento[];
/** Días enteros entre dos fechas YYYY-MM-DD sin conversiones de zona horaria. */
export declare function fechaServidor(): string;
export declare function diasRestantesDesdeFecha(fechaVencimiento: string | Date, fechaReferencia?: string): number;
/** Clasificación escalonada. Acepta null para productos sin lotes con stock. */
export declare function clasificarVencimiento(diasRestantes: number | null): NivelAlertaVencimiento;
/**
 * Construye el objeto alertaVencimiento usado en TODAS las respuestas de lotes.
 * `stock`/`estado` son opcionales: si se envían, endurecen los permisos.
 * `elegibleParaDescuento` significa "dentro de la ventana recomendada (0..90d)";
 * el nivel crítico es elegible pero exige confirmación explícita.
 */
export declare function buildAlertaVencimiento(diasRestantes: number | null, contexto?: {
    stock?: number | null;
    estado?: string | null;
}): IAlertaVencimiento;
/** Agrega diasRestantes + alertaVencimiento a una fila de lote sin perder campos. */
export declare function conAlertaVencimiento<T extends Record<string, any>>(fila: T, contexto?: {
    stock?: number | null;
    estado?: string | null;
}): T & {
    diasRestantes: number | null;
    alertaVencimiento: IAlertaVencimiento;
};
/** true cuando el lote ya venció aunque su estado en BD siga siendo 'activo'. */
export declare function esLoteVencido(fila: {
    diasRestantes?: unknown;
    diasParaVencer?: unknown;
    fechaVencimiento?: unknown;
}): boolean;
export declare const sqlDiasRestantes: (alias: string) => string;
export declare const sqlNivelVencimiento: (alias: string) => string;
declare const _default: {
    buildAlertaVencimiento: typeof buildAlertaVencimiento;
    clasificarVencimiento: typeof clasificarVencimiento;
    conAlertaVencimiento: typeof conAlertaVencimiento;
    diasRestantesDesdeFecha: typeof diasRestantesDesdeFecha;
    esLoteVencido: typeof esLoteVencido;
    fechaServidor: typeof fechaServidor;
    sqlDiasRestantes: (alias: string) => string;
    sqlNivelVencimiento: (alias: string) => string;
};
export default _default;
