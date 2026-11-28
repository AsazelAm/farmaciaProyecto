import { type IAlertaVencimiento } from '../Services/VencimientoService';
export type TipoDescuento = 'porcentaje' | 'monto';
export type NivelVencimiento = 'critico' | 'proximo' | 'normal';
export type EstadoDescuentoFiltro = 'todos' | 'con' | 'sin' | 'vigente' | 'inactivo';
/** ejecutor válido tanto para el pool como para una Connection dentro de una transacción */
export type Executor = {
    query: (sql: string, params?: any[]) => Promise<any>;
};
export interface IDescuentoLoteFiltros {
    busqueda?: string;
    vencimientoDesde?: string;
    vencimientoHasta?: string;
    nivelVencimiento?: NivelVencimiento;
    nivelAlerta?: string;
    estadoDescuento?: EstadoDescuentoFiltro;
    pagina?: number;
    porPagina?: number;
}
export interface IDescuentoLoteInput {
    idLote: number;
    tipoDescuento: TipoDescuento;
    valor: number;
    activo: boolean;
    motivo?: string | null;
    fechaInicio?: string | null;
    fechaFin?: string | null;
    /** Requerido por el backend cuando el lote está en nivel 'critico' (<= 30d). */
    confirmarCritico?: boolean;
}
export interface IDescuentoVigente {
    idDescuentoLote: number;
    idLote: number;
    tipoDescuento: TipoDescuento;
    valor: number;
    motivo: string | null;
    fechaInicio: string | null;
    fechaFin: string | null;
    precioUnitario: number;
    descuentoUnitario: number;
    precioFinal: number;
}
export interface ILoteDescuentoRow {
    idLote: number;
    codigo: string;
    numeroLote: string;
    stock: number;
    stockDisponible: number;
    fechaVencimiento: string;
    diasParaVencer: number;
    /** Campo histórico del front (critico | proximo | normal). */
    nivelVencimiento: NivelVencimiento;
    /** Clasificación canónica del servicio centralizado. */
    nivelAlerta: string;
    alertaVencimiento: IAlertaVencimiento;
    idProducto: number;
    nombreComercial: string;
    codigoBarra: string;
    precioOriginal: number;
    idDescuentoLote: number | null;
    tipoDescuento: TipoDescuento | null;
    valor: number | null;
    activo: boolean;
    motivo: string | null;
    fechaInicio: string | null;
    fechaFin: string | null;
    descuentoVigente: boolean;
    descuentoUnitario: number;
    precioFinal: number;
}
/** Redondeo y límite de seguridad: ningún descuento puede superar el precio. */
export declare function calcularDescuentoUnitario(tipo: TipoDescuento, valor: number, precioUnitario: number): number;
/** Vigencia de la campaña en el instante exacto de la consulta. */
export declare const CONDICION_DESCUENTO_VIGENTE = "dl.activo = 1\n     AND (dl.fechaInicio IS NULL OR dl.fechaInicio <= NOW())\n     AND (dl.fechaFin IS NULL OR dl.fechaFin >= NOW())";
/** Descuento unitario calculado en SQL con la MISMA fórmula que calcularDescuentoUnitario. */
export declare const SQL_DESCUENTO_UNITARIO = "CASE WHEN dl.tipoDescuento = 'porcentaje'\n            THEN ROUND(p.precio * dl.valor / 100, 2)\n            ELSE LEAST(dl.valor, p.precio)\n          END";
declare const DataDescuentoLote: {
    /**
     * Lotes vendibles ordenados por FEFO (vencimiento ascendente) con su
     * campaña de descuento, si tiene. Soporta búsqueda, rango de vencimiento,
     * nivel de urgencia y estado del descuento.
     */
    listar(filtros: IDescuentoLoteFiltros): Promise<{
        data: ILoteDescuentoRow[];
        total: number;
    }>;
    /**
     * Descuento vigente de UN lote. Devuelve null si no hay campaña activa,
     * si está fuera de rango de fechas o si el lote no es vendible.
     * Acepta un executor opcional para ejecutarse DENTRO de la transacción de venta.
     */
    obtenerVigente(idLote: number, executor?: Executor): Promise<IDescuentoVigente | null>;
    /** Versión por lote para el carrito del POS (una sola consulta). */
    obtenerVigentesPorLotes(idsLote: number[], executor?: Executor): Promise<Map<number, IDescuentoVigente>>;
    /**
     * Crear o actualizar campañas (INSERT ... ON DUPLICATE KEY UPDATE por idLote).
     * Valida que el monto no supere producto.precio y que el porcentaje esté en 0..100.
     * Todo dentro de una transacción: o se aplican todos o ninguno.
     */
    upsertMultiple(descuentos: IDescuentoLoteInput[]): Promise<number>;
    /** Activar / desactivar campañas existentes sin borrar el registro. */
    setActivo(idsLote: number[], activo: boolean): Promise<number>;
    /** Borrar definitivamente la campaña de los lotes indicados. */
    eliminar(idsLote: number[]): Promise<number>;
};
export { DataDescuentoLote };
export default DataDescuentoLote;
