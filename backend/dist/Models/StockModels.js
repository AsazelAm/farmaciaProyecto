"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SQL_RECALCULAR_STOCK_TOTAL = exports.CONDICION_LOTE_VENDIBLE = exports.SQL_RESERVA_BAJA_ACTIVA = void 0;
exports.recalcularStockTotal = recalcularStockTotal;
exports.recalcularStockTotales = recalcularStockTotales;
// ═══════════════════════════════════════════════════════════════════════════
// DECISIÓN DE MODELO: `producto.stockTotal` = STOCK VENDIBLE REAL
// ---------------------------------------------------------------------------
// `producto.stockTotal` existe como columna, por lo que se mantiene como
// snapshot, pero SIEMPRE se recalcula con esta única regla:
//
//     SUM(GREATEST(l.stock - reservaBajaActiva, 0))
//       donde lote.estado = 'activo'
//         y lote.fechaVencimiento > CURDATE()
//
// `reservaBajaActiva` = SUM(cantidadAfectada) de mermalote en estado
// 'pendiente' o 'aprobada' para ese lote. Así una baja parcial solo reserva
// la cantidad afectada y el resto del lote sigue vendible.
//
// Toda operación que modifique `lote.stock`, `lote.estado` o mermas activas
// debe llamar a `recalcularStockTotal` DENTRO de la misma transacción SQL.
// ═══════════════════════════════════════════════════════════════════════════
/** Subconsulta SQL: unidades reservadas por bajas pendientes/aprobadas de un lote. */
const SQL_RESERVA_BAJA_ACTIVA = (aliasLote) => `(
    SELECT COALESCE(SUM(b.cantidadAfectada), 0)
    FROM mermalote b
    WHERE b.idLote = ${aliasLote}.idLote
      AND b.estado IN ('pendiente','aprobada')
)`;
exports.SQL_RESERVA_BAJA_ACTIVA = SQL_RESERVA_BAJA_ACTIVA;
/** Condición SQL reutilizable: lote vendible si está activo, vigente y con stock efectivo. */
exports.CONDICION_LOTE_VENDIBLE = `l.estado = 'activo' AND l.fechaVencimiento > CURDATE() AND (l.stock - ${(0, exports.SQL_RESERVA_BAJA_ACTIVA)('l')}) > 0`;
/** UPDATE canónico del snapshot de stock vendible (alias `p` = producto). */
exports.SQL_RECALCULAR_STOCK_TOTAL = `
    UPDATE producto p
    SET stockTotal = (
        SELECT COALESCE(SUM(GREATEST(l.stock - ${(0, exports.SQL_RESERVA_BAJA_ACTIVA)('l')}, 0)), 0)
        FROM lote l
        WHERE l.idProducto = p.idProducto
          AND l.estado = 'activo'
          AND l.fechaVencimiento > CURDATE()
    )
    WHERE p.idProducto = ?
`;
/** Recalcula el stock vendible de UN producto usando la conexión de la transacción. */
async function recalcularStockTotal(conn, idProducto) {
    await conn.query(exports.SQL_RECALCULAR_STOCK_TOTAL, [idProducto]);
}
/** Recalcula el stock vendible de VARIOS productos (ids únicos y válidos). */
async function recalcularStockTotales(conn, idsProducto) {
    const ids = [...new Set(idsProducto.filter((id) => Number.isInteger(id) && id > 0))];
    for (const id of ids) {
        await recalcularStockTotal(conn, id);
    }
}
//# sourceMappingURL=StockModels.js.map