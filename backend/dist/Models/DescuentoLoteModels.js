"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataDescuentoLote = exports.SQL_DESCUENTO_UNITARIO = exports.CONDICION_DESCUENTO_VIGENTE = void 0;
exports.calcularDescuentoUnitario = calcularDescuentoUnitario;
const db_1 = __importDefault(require("../config/db"));
const errors_1 = require("../Utils/errors");
const VencimientoService_1 = require("../Services/VencimientoService");
const num = (valor) => Number(valor ?? 0);
const round2 = (valor) => Math.round((valor + Number.EPSILON) * 100) / 100;
/** Redondeo y límite de seguridad: ningún descuento puede superar el precio. */
function calcularDescuentoUnitario(tipo, valor, precioUnitario) {
    const precio = Math.max(0, num(precioUnitario));
    const monto = Math.max(0, num(valor));
    const calculado = tipo === 'porcentaje' ? (precio * monto) / 100 : monto;
    return round2(Math.min(precio, Math.max(0, calculado)));
}
/** El servicio central manda; aquí solo se traduce al valor histórico del front. */
function nivelDe(dias) {
    const nivel = (0, VencimientoService_1.buildAlertaVencimiento)(dias).nivel;
    if (nivel === 'critico')
        return 'critico';
    if (nivel === 'alerta_descuento')
        return 'proximo';
    return 'normal';
}
/** Reservas activas de merma: mismo criterio que VentaModels / StockModels. */
const SQL_RESERVA = (alias) => `COALESCE((SELECT SUM(b.cantidadAfectada) FROM mermalote b
       WHERE b.idLote = ${alias}.idLote AND b.estado IN ('pendiente','aprobada')), 0)`;
/** Vigencia de la campaña en el instante exacto de la consulta. */
exports.CONDICION_DESCUENTO_VIGENTE = `dl.activo = 1
     AND (dl.fechaInicio IS NULL OR dl.fechaInicio <= NOW())
     AND (dl.fechaFin IS NULL OR dl.fechaFin >= NOW())`;
/** Lote vendible (regla de negocio de farmacia: activo, con stock y no vencido). */
// Igual criterio que VentaModels: vencimiento ESTRICTAMENTE posterior a hoy.
const CONDICION_LOTE_VENDIBLE = `l.estado = 'activo' AND l.stock > 0 AND l.fechaVencimiento > CURDATE() AND p.estado = 1`;
/** datetime-local del navegador ("2026-11-27T10:30") → DATETIME de MariaDB. */
function normalizarFecha(valor) {
    if (valor === null || valor === undefined || valor === '')
        return null;
    return String(valor).trim().replace('T', ' ').slice(0, 19);
}
/** Descuento unitario calculado en SQL con la MISMA fórmula que calcularDescuentoUnitario. */
exports.SQL_DESCUENTO_UNITARIO = `CASE WHEN dl.tipoDescuento = 'porcentaje'
            THEN ROUND(p.precio * dl.valor / 100, 2)
            ELSE LEAST(dl.valor, p.precio)
          END`;
/** Proyección reutilizable por listado y por consulta de vigente. */
const SQL_DESCUENTO_VIGENTE = `
    dl.idDescuentoLote, dl.idLote, dl.tipoDescuento, dl.valor, dl.motivo,
    dl.fechaInicio, dl.fechaFin, p.precio AS precioUnitario,
    ${exports.SQL_DESCUENTO_UNITARIO} AS descuentoUnitario,
    ROUND(p.precio - ${exports.SQL_DESCUENTO_UNITARIO}, 2) AS precioFinal
`;
function normalizarDescuento(row) {
    return {
        idDescuentoLote: num(row.idDescuentoLote),
        idLote: num(row.idLote),
        tipoDescuento: row.tipoDescuento,
        valor: num(row.valor),
        motivo: row.motivo ?? null,
        fechaInicio: row.fechaInicio ?? null,
        fechaFin: row.fechaFin ?? null,
        precioUnitario: num(row.precioUnitario),
        descuentoUnitario: num(row.descuentoUnitario),
        precioFinal: num(row.precioFinal),
    };
}
const DataDescuentoLote = {
    /**
     * Lotes vendibles ordenados por FEFO (vencimiento ascendente) con su
     * campaña de descuento, si tiene. Soporta búsqueda, rango de vencimiento,
     * nivel de urgencia y estado del descuento.
     */
    async listar(filtros) {
        const executor = db_1.default;
        const params = [];
        let where = `WHERE ${CONDICION_LOTE_VENDIBLE}`;
        if (filtros.busqueda?.trim()) {
            const termino = `%${filtros.busqueda.trim().toLowerCase()}%`;
            where += ` AND (
                LOWER(p.nombreComercial) LIKE ?
                OR LOWER(p.codigoBarra) LIKE ?
                OR LOWER(l.numeroLote) LIKE ?
                OR LOWER(l.codigo) LIKE ?
            )`;
            params.push(termino, termino, termino, termino);
        }
        if (filtros.vencimientoDesde) {
            where += ` AND l.fechaVencimiento >= ?`;
            params.push(filtros.vencimientoDesde);
        }
        if (filtros.vencimientoHasta) {
            where += ` AND l.fechaVencimiento <= ?`;
            params.push(filtros.vencimientoHasta);
        }
        if (filtros.nivelVencimiento === 'critico') {
            where += ` AND ${(0, VencimientoService_1.sqlDiasRestantes)('l')} BETWEEN 0 AND 30`;
        }
        else if (filtros.nivelVencimiento === 'proximo') {
            where += ` AND ${(0, VencimientoService_1.sqlDiasRestantes)('l')} BETWEEN 31 AND 90`;
        }
        else if (filtros.nivelVencimiento === 'normal') {
            where += ` AND ${(0, VencimientoService_1.sqlDiasRestantes)('l')} > 90`;
        }
        // Filtro canónico (el mismo que usa /api/alertas-vencimiento).
        if (filtros.nivelAlerta === 'vencido') {
            where += ` AND 1 = 0`; // este listado solo contiene lotes vendibles
        }
        else if (filtros.nivelAlerta === 'critico') {
            where += ` AND ${(0, VencimientoService_1.sqlDiasRestantes)('l')} BETWEEN 0 AND 30`;
        }
        else if (filtros.nivelAlerta === 'alerta_descuento') {
            where += ` AND ${(0, VencimientoService_1.sqlDiasRestantes)('l')} BETWEEN 31 AND 90`;
        }
        else if (filtros.nivelAlerta === 'preventivo') {
            where += ` AND ${(0, VencimientoService_1.sqlDiasRestantes)('l')} BETWEEN 91 AND 120`;
        }
        else if (filtros.nivelAlerta === 'normal') {
            where += ` AND ${(0, VencimientoService_1.sqlDiasRestantes)('l')} > 120`;
        }
        if (filtros.estadoDescuento === 'con') {
            where += ` AND dl.idDescuentoLote IS NOT NULL`;
        }
        else if (filtros.estadoDescuento === 'sin') {
            where += ` AND dl.idDescuentoLote IS NULL`;
        }
        else if (filtros.estadoDescuento === 'vigente') {
            where += ` AND ${exports.CONDICION_DESCUENTO_VIGENTE}`;
        }
        else if (filtros.estadoDescuento === 'inactivo') {
            where += ` AND dl.idDescuentoLote IS NOT NULL AND NOT (${exports.CONDICION_DESCUENTO_VIGENTE})`;
        }
        const from = `FROM lote l
            INNER JOIN producto p ON p.idProducto = l.idProducto
            LEFT JOIN descuentolote dl ON dl.idLote = l.idLote
            ${where}`;
        const countRows = await executor.query(`SELECT COUNT(*) AS total ${from}`, params);
        const total = num(countRows[0]?.total);
        const pagina = Math.max(1, num(filtros.pagina) || 1);
        const porPagina = Math.min(500, Math.max(1, num(filtros.porPagina) || 50));
        const offset = (pagina - 1) * porPagina;
        const rows = await executor.query(`SELECT l.idLote, l.codigo, l.numeroLote, l.stock, l.estado, l.fechaVencimiento,
                    ${(0, VencimientoService_1.sqlDiasRestantes)('l')} AS diasRestantes,
                    GREATEST(l.stock - ${SQL_RESERVA('l')}, 0) AS stockDisponible,
                    p.idProducto, p.nombreComercial, p.codigoBarra, p.precio AS precioOriginal,
                    dl.idDescuentoLote, dl.tipoDescuento, dl.valor, dl.activo, dl.motivo,
                    dl.fechaInicio, dl.fechaFin,
                    CASE WHEN ${exports.CONDICION_DESCUENTO_VIGENTE} THEN 1 ELSE 0 END AS descuentoVigente,
                    CASE WHEN ${exports.CONDICION_DESCUENTO_VIGENTE}
                         THEN ${exports.SQL_DESCUENTO_UNITARIO} ELSE 0 END AS descuentoUnitario,
                    CASE WHEN ${exports.CONDICION_DESCUENTO_VIGENTE}
                         THEN ROUND(p.precio - ${exports.SQL_DESCUENTO_UNITARIO}, 2) ELSE p.precio END AS precioFinal
             ${from}
             ORDER BY l.fechaVencimiento ASC, l.idLote ASC
             LIMIT ? OFFSET ?`, [...params, porPagina, offset]);
        const data = rows.map((row) => {
            const conAlerta = (0, VencimientoService_1.conAlertaVencimiento)(row, { stock: row.stockDisponible, estado: row.estado });
            const dias = Number(conAlerta.diasRestantes ?? 0);
            return {
                ...conAlerta,
                idLote: num(row.idLote),
                codigo: row.codigo,
                numeroLote: row.numeroLote,
                stock: num(row.stock),
                stockDisponible: num(row.stockDisponible),
                fechaVencimiento: row.fechaVencimiento,
                diasParaVencer: dias,
                nivelVencimiento: nivelDe(dias),
                nivelAlerta: conAlerta.alertaVencimiento.nivel,
                idProducto: num(row.idProducto),
                nombreComercial: row.nombreComercial,
                codigoBarra: row.codigoBarra,
                precioOriginal: num(row.precioOriginal),
                idDescuentoLote: row.idDescuentoLote == null ? null : num(row.idDescuentoLote),
                tipoDescuento: row.tipoDescuento ?? null,
                valor: row.valor == null ? null : num(row.valor),
                activo: Boolean(num(row.activo)),
                motivo: row.motivo ?? null,
                fechaInicio: row.fechaInicio ?? null,
                fechaFin: row.fechaFin ?? null,
                descuentoVigente: num(row.descuentoVigente) === 1,
                descuentoUnitario: num(row.descuentoUnitario),
                precioFinal: num(row.precioFinal),
            };
        });
        return { data, total };
    },
    /**
     * Descuento vigente de UN lote. Devuelve null si no hay campaña activa,
     * si está fuera de rango de fechas o si el lote no es vendible.
     * Acepta un executor opcional para ejecutarse DENTRO de la transacción de venta.
     */
    async obtenerVigente(idLote, executor = db_1.default) {
        const rows = await executor.query(`SELECT ${SQL_DESCUENTO_VIGENTE}
             FROM descuentolote dl
             INNER JOIN lote l ON l.idLote = dl.idLote
             INNER JOIN producto p ON p.idProducto = l.idProducto
             WHERE dl.idLote = ? AND ${exports.CONDICION_DESCUENTO_VIGENTE}
               AND ${CONDICION_LOTE_VENDIBLE}
             LIMIT 1`, [idLote]);
        const row = rows[0];
        return row ? normalizarDescuento(row) : null;
    },
    /** Versión por lote para el carrito del POS (una sola consulta). */
    async obtenerVigentesPorLotes(idsLote, executor = db_1.default) {
        const ids = [...new Set(idsLote.map(Number).filter((id) => Number.isInteger(id) && id > 0))];
        if (ids.length === 0)
            return new Map();
        const rows = await executor.query(`SELECT ${SQL_DESCUENTO_VIGENTE}
             FROM descuentolote dl
             INNER JOIN lote l ON l.idLote = dl.idLote
             INNER JOIN producto p ON p.idProducto = l.idProducto
             WHERE dl.idLote IN (${ids.map(() => '?').join(', ')})
               AND ${exports.CONDICION_DESCUENTO_VIGENTE}
               AND ${CONDICION_LOTE_VENDIBLE}`, ids);
        return new Map(rows.map((row) => {
            const descuento = normalizarDescuento(row);
            return [descuento.idLote, descuento];
        }));
    },
    /**
     * Crear o actualizar campañas (INSERT ... ON DUPLICATE KEY UPDATE por idLote).
     * Valida que el monto no supere producto.precio y que el porcentaje esté en 0..100.
     * Todo dentro de una transacción: o se aplican todos o ninguno.
     */
    async upsertMultiple(descuentos) {
        if (!descuentos || descuentos.length === 0)
            throw (0, errors_1.badRequest)('No se enviaron descuentos para aplicar.');
        const conn = await db_1.default.getConnection();
        await conn.beginTransaction();
        try {
            const ids = [...new Set(descuentos.map((d) => Number(d.idLote)))];
            const filas = await conn.query(`SELECT l.idLote, l.estado, ${(0, VencimientoService_1.sqlDiasRestantes)('l')} AS diasRestantes,
                        p.precio, p.nombreComercial
                 FROM lote l INNER JOIN producto p ON p.idProducto = l.idProducto
                 WHERE l.idLote IN (${ids.map(() => '?').join(', ')})`, ids);
            const precios = new Map(filas.map((f) => [
                num(f.idLote),
                {
                    precio: num(f.precio),
                    nombre: f.nombreComercial,
                    alerta: (0, VencimientoService_1.buildAlertaVencimiento)(Number(f.diasRestantes), { estado: f.estado }),
                },
            ]));
            const posteriores = new Map();
            for (const descuento of descuentos) {
                const idLote = Number(descuento.idLote);
                const producto = precios.get(idLote);
                if (!producto)
                    throw (0, errors_1.notFound)(`El lote #${idLote} no existe o no es válido.`);
                if (producto.alerta.nivel === 'vencido') {
                    throw (0, errors_1.badRequest)(`No se puede descontar el lote #${idLote}: ${producto.alerta.advertencia}`);
                }
                if (producto.alerta.nivel === 'critico' && descuento.confirmarCritico !== true) {
                    throw (0, errors_1.badRequest)(`El lote #${idLote} es CRÍTICO (${producto.alerta.diasRestantes} días). ${producto.alerta.advertencia} ` +
                        `Confirma explícitamente con confirmarCritico: true para aplicar el descuento.`);
                }
                const valor = num(descuento.valor);
                if (!Number.isFinite(valor) || valor < 0) {
                    throw (0, errors_1.badRequest)(`El valor del descuento debe ser mayor o igual a 0 (lote #${idLote}).`);
                }
                if (descuento.tipoDescuento === 'porcentaje' && valor > 100) {
                    throw (0, errors_1.badRequest)(`El porcentaje no puede superar 100% (lote #${idLote}).`);
                }
                if (descuento.tipoDescuento === 'monto' && valor > producto.precio) {
                    throw (0, errors_1.badRequest)(`El monto Bs ${valor.toFixed(2)} supera el precio de ${producto.nombre} (Bs ${producto.precio.toFixed(2)}).`);
                }
                const fechaInicio = normalizarFecha(descuento.fechaInicio);
                const fechaFin = normalizarFecha(descuento.fechaFin);
                if (fechaInicio && fechaFin && fechaFin < fechaInicio) {
                    throw (0, errors_1.badRequest)(`fechaFin no puede ser menor que fechaInicio (lote #${idLote}).`);
                }
                // Si un mismo idLote aparece dos veces, gana la última configuración.
                posteriores.set(idLote, { ...descuento, idLote, fechaInicio, fechaFin });
            }
            for (const d of posteriores.values()) {
                await conn.query(`INSERT INTO descuentolote
                        (idLote, tipoDescuento, valor, fechaInicio, fechaFin, activo, motivo)
                     VALUES (?, ?, ?, ?, ?, ?, ?)
                     ON DUPLICATE KEY UPDATE
                        tipoDescuento = VALUES(tipoDescuento),
                        valor = VALUES(valor),
                        fechaInicio = VALUES(fechaInicio),
                        fechaFin = VALUES(fechaFin),
                        activo = VALUES(activo),
                        motivo = VALUES(motivo),
                        fechaModificacion = NOW()`, [
                    d.idLote,
                    d.tipoDescuento,
                    num(d.valor),
                    d.fechaInicio ?? null,
                    d.fechaFin ?? null,
                    d.activo ? 1 : 0,
                    d.motivo?.trim() || null,
                ]);
            }
            await conn.commit();
            return posteriores.size;
        }
        catch (error) {
            await conn.rollback();
            throw error;
        }
        finally {
            conn.release();
        }
    },
    /** Activar / desactivar campañas existentes sin borrar el registro. */
    async setActivo(idsLote, activo) {
        const ids = [...new Set(idsLote.map(Number))];
        if (ids.length === 0)
            throw (0, errors_1.badRequest)('Debe seleccionar al menos un lote.');
        const result = await db_1.default.query(`UPDATE descuentolote SET activo = ?, fechaModificacion = NOW()
             WHERE idLote IN (${ids.map(() => '?').join(', ')})`, [activo ? 1 : 0, ...ids]);
        return num(result.affectedRows);
    },
    /** Borrar definitivamente la campaña de los lotes indicados. */
    async eliminar(idsLote) {
        const ids = [...new Set(idsLote.map(Number))];
        if (ids.length === 0)
            throw (0, errors_1.badRequest)('Debe seleccionar al menos un lote.');
        const result = await db_1.default.query(`DELETE FROM descuentolote WHERE idLote IN (${ids.map(() => '?').join(', ')})`, ids);
        return num(result.affectedRows);
    },
};
exports.DataDescuentoLote = DataDescuentoLote;
exports.default = DataDescuentoLote;
//# sourceMappingURL=DescuentoLoteModels.js.map