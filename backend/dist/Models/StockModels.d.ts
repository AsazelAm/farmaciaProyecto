import type { PoolConnection } from 'mariadb';
/** Subconsulta SQL: unidades reservadas por bajas pendientes/aprobadas de un lote. */
export declare const SQL_RESERVA_BAJA_ACTIVA: (aliasLote: string) => string;
/** Condición SQL reutilizable: lote vendible si está activo, vigente y con stock efectivo. */
export declare const CONDICION_LOTE_VENDIBLE: string;
/** UPDATE canónico del snapshot de stock vendible (alias `p` = producto). */
export declare const SQL_RECALCULAR_STOCK_TOTAL: string;
/** Recalcula el stock vendible de UN producto usando la conexión de la transacción. */
export declare function recalcularStockTotal(conn: PoolConnection, idProducto: number): Promise<void>;
/** Recalcula el stock vendible de VARIOS productos (ids únicos y válidos). */
export declare function recalcularStockTotales(conn: PoolConnection, idsProducto: number[]): Promise<void>;
