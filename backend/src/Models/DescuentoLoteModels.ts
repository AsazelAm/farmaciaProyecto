import conectar from '../config/db';
import { badRequest, notFound } from '../Utils/errors';
import {
    buildAlertaVencimiento,
    conAlertaVencimiento,
    sqlDiasRestantes,
    type IAlertaVencimiento,
} from '../Services/VencimientoService';

// ============================================================================
// Descuentos por lote (campañas vigentes) — SQL parametrizado + tipado estricto
// ============================================================================

export type TipoDescuento = 'porcentaje' | 'monto';
export type NivelVencimiento = 'critico' | 'proximo' | 'normal';
export type EstadoDescuentoFiltro = 'todos' | 'con' | 'sin' | 'vigente' | 'inactivo';

/** ejecutor válido tanto para el pool como para una Connection dentro de una transacción */
export type Executor = { query: (sql: string, params?: any[]) => Promise<any> };

export interface IDescuentoLoteFiltros {
    busqueda?: string;
    vencimientoDesde?: string; // YYYY-MM-DD
    vencimientoHasta?: string; // YYYY-MM-DD
    nivelVencimiento?: NivelVencimiento; // valor histórico del front
    nivelAlerta?: string; // nivel canónico del servicio centralizado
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

const num = (valor: unknown): number => Number(valor ?? 0);

const round2 = (valor: number): number => Math.round((valor + Number.EPSILON) * 100) / 100;

/** Redondeo y límite de seguridad: ningún descuento puede superar el precio. */
export function calcularDescuentoUnitario(
    tipo: TipoDescuento,
    valor: number,
    precioUnitario: number
): number {
    const precio = Math.max(0, num(precioUnitario));
    const monto = Math.max(0, num(valor));
    const calculado = tipo === 'porcentaje' ? (precio * monto) / 100 : monto;
    return round2(Math.min(precio, Math.max(0, calculado)));
}

/** El servicio central manda; aquí solo se traduce al valor histórico del front. */
function nivelDe(dias: number): NivelVencimiento {
    const nivel = buildAlertaVencimiento(dias).nivel;
    if (nivel === 'critico') return 'critico';
    if (nivel === 'alerta_descuento') return 'proximo';
    return 'normal';
}

/** Reservas activas de merma: mismo criterio que VentaModels / StockModels. */
const SQL_RESERVA = (alias: string) =>
    `COALESCE((SELECT SUM(b.cantidadAfectada) FROM mermalote b
       WHERE b.idLote = ${alias}.idLote AND b.estado IN ('pendiente','aprobada')), 0)`;

/** Vigencia de la campaña en el instante exacto de la consulta. */
export const CONDICION_DESCUENTO_VIGENTE =
    `dl.activo = 1
     AND (dl.fechaInicio IS NULL OR dl.fechaInicio <= NOW())
     AND (dl.fechaFin IS NULL OR dl.fechaFin >= NOW())`;

/** Lote vendible (regla de negocio de farmacia: activo, con stock y no vencido). */
// Igual criterio que VentaModels: vencimiento ESTRICTAMENTE posterior a hoy.
const CONDICION_LOTE_VENDIBLE =
    `l.estado = 'activo' AND l.stock > 0 AND l.fechaVencimiento > CURDATE() AND p.estado = 1`;

/** datetime-local del navegador ("2026-11-27T10:30") → DATETIME de MariaDB. */
function normalizarFecha(valor: unknown): string | null {
    if (valor === null || valor === undefined || valor === '') return null;
    return String(valor).trim().replace('T', ' ').slice(0, 19);
}

/** Descuento unitario calculado en SQL con la MISMA fórmula que calcularDescuentoUnitario. */
export const SQL_DESCUENTO_UNITARIO =
    `CASE WHEN dl.tipoDescuento = 'porcentaje'
            THEN ROUND(p.precio * dl.valor / 100, 2)
            ELSE LEAST(dl.valor, p.precio)
          END`;

/** Proyección reutilizable por listado y por consulta de vigente. */
const SQL_DESCUENTO_VIGENTE = `
    dl.idDescuentoLote, dl.idLote, dl.tipoDescuento, dl.valor, dl.motivo,
    dl.fechaInicio, dl.fechaFin, p.precio AS precioUnitario,
    ${SQL_DESCUENTO_UNITARIO} AS descuentoUnitario,
    ROUND(p.precio - ${SQL_DESCUENTO_UNITARIO}, 2) AS precioFinal
`;

function normalizarDescuento(row: any): IDescuentoVigente {
    return {
        idDescuentoLote: num(row.idDescuentoLote),
        idLote: num(row.idLote),
        tipoDescuento: row.tipoDescuento as TipoDescuento,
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
    async listar(filtros: IDescuentoLoteFiltros): Promise<{ data: ILoteDescuentoRow[]; total: number }> {
        const executor: Executor = conectar;
        const params: any[] = [];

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
            where += ` AND ${sqlDiasRestantes('l')} BETWEEN 0 AND 30`;
        } else if (filtros.nivelVencimiento === 'proximo') {
            where += ` AND ${sqlDiasRestantes('l')} BETWEEN 31 AND 90`;
        } else if (filtros.nivelVencimiento === 'normal') {
            where += ` AND ${sqlDiasRestantes('l')} > 90`;
        }

        // Filtro canónico (el mismo que usa /api/alertas-vencimiento).
        if (filtros.nivelAlerta === 'vencido') {
            where += ` AND 1 = 0`; // este listado solo contiene lotes vendibles
        } else if (filtros.nivelAlerta === 'critico') {
            where += ` AND ${sqlDiasRestantes('l')} BETWEEN 0 AND 30`;
        } else if (filtros.nivelAlerta === 'alerta_descuento') {
            where += ` AND ${sqlDiasRestantes('l')} BETWEEN 31 AND 90`;
        } else if (filtros.nivelAlerta === 'preventivo') {
            where += ` AND ${sqlDiasRestantes('l')} BETWEEN 91 AND 120`;
        } else if (filtros.nivelAlerta === 'normal') {
            where += ` AND ${sqlDiasRestantes('l')} > 120`;
        }

        if (filtros.estadoDescuento === 'con') {
            where += ` AND dl.idDescuentoLote IS NOT NULL`;
        } else if (filtros.estadoDescuento === 'sin') {
            where += ` AND dl.idDescuentoLote IS NULL`;
        } else if (filtros.estadoDescuento === 'vigente') {
            where += ` AND ${CONDICION_DESCUENTO_VIGENTE}`;
        } else if (filtros.estadoDescuento === 'inactivo') {
            where += ` AND dl.idDescuentoLote IS NOT NULL AND NOT (${CONDICION_DESCUENTO_VIGENTE})`;
        }

        const from = `FROM lote l
            INNER JOIN producto p ON p.idProducto = l.idProducto
            LEFT JOIN descuentolote dl ON dl.idLote = l.idLote
            ${where}`;

        const countRows = await executor.query(`SELECT COUNT(*) AS total ${from}`, params);
        const total = num((countRows as any[])[0]?.total);

        const pagina = Math.max(1, num(filtros.pagina) || 1);
        const porPagina = Math.min(500, Math.max(1, num(filtros.porPagina) || 50));
        const offset = (pagina - 1) * porPagina;

        const rows = await executor.query(
            `SELECT l.idLote, l.codigo, l.numeroLote, l.stock, l.estado, l.fechaVencimiento,
                    ${sqlDiasRestantes('l')} AS diasRestantes,
                    GREATEST(l.stock - ${SQL_RESERVA('l')}, 0) AS stockDisponible,
                    p.idProducto, p.nombreComercial, p.codigoBarra, p.precio AS precioOriginal,
                    dl.idDescuentoLote, dl.tipoDescuento, dl.valor, dl.activo, dl.motivo,
                    dl.fechaInicio, dl.fechaFin,
                    CASE WHEN ${CONDICION_DESCUENTO_VIGENTE} THEN 1 ELSE 0 END AS descuentoVigente,
                    CASE WHEN ${CONDICION_DESCUENTO_VIGENTE}
                         THEN ${SQL_DESCUENTO_UNITARIO} ELSE 0 END AS descuentoUnitario,
                    CASE WHEN ${CONDICION_DESCUENTO_VIGENTE}
                         THEN ROUND(p.precio - ${SQL_DESCUENTO_UNITARIO}, 2) ELSE p.precio END AS precioFinal
             ${from}
             ORDER BY l.fechaVencimiento ASC, l.idLote ASC
             LIMIT ? OFFSET ?`,
            [...params, porPagina, offset]
        );

        const data = (rows as any[]).map((row: any): ILoteDescuentoRow => {
            const conAlerta = conAlertaVencimiento(row, { stock: row.stockDisponible, estado: row.estado });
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
                tipoDescuento: (row.tipoDescuento as TipoDescuento) ?? null,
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
    async obtenerVigente(idLote: number, executor: Executor = conectar): Promise<IDescuentoVigente | null> {
        const rows = await executor.query(
            `SELECT ${SQL_DESCUENTO_VIGENTE}
             FROM descuentolote dl
             INNER JOIN lote l ON l.idLote = dl.idLote
             INNER JOIN producto p ON p.idProducto = l.idProducto
             WHERE dl.idLote = ? AND ${CONDICION_DESCUENTO_VIGENTE}
               AND ${CONDICION_LOTE_VENDIBLE}
             LIMIT 1`,
            [idLote]
        );
        const row = (rows as any[])[0];
        return row ? normalizarDescuento(row) : null;
    },

    /** Versión por lote para el carrito del POS (una sola consulta). */
    async obtenerVigentesPorLotes(
        idsLote: number[],
        executor: Executor = conectar
    ): Promise<Map<number, IDescuentoVigente>> {
        const ids = [...new Set(idsLote.map(Number).filter((id) => Number.isInteger(id) && id > 0))];
        if (ids.length === 0) return new Map();
        const rows = await executor.query(
            `SELECT ${SQL_DESCUENTO_VIGENTE}
             FROM descuentolote dl
             INNER JOIN lote l ON l.idLote = dl.idLote
             INNER JOIN producto p ON p.idProducto = l.idProducto
             WHERE dl.idLote IN (${ids.map(() => '?').join(', ')})
               AND ${CONDICION_DESCUENTO_VIGENTE}
               AND ${CONDICION_LOTE_VENDIBLE}`,
            ids
        );
        return new Map(
            (rows as any[]).map((row: any) => {
                const descuento = normalizarDescuento(row);
                return [descuento.idLote, descuento] as [number, IDescuentoVigente];
            })
        );
    },

    /**
     * Crear o actualizar campañas (INSERT ... ON DUPLICATE KEY UPDATE por idLote).
     * Valida que el monto no supere producto.precio y que el porcentaje esté en 0..100.
     * Todo dentro de una transacción: o se aplican todos o ninguno.
     */
    async upsertMultiple(descuentos: IDescuentoLoteInput[]): Promise<number> {
        if (!descuentos || descuentos.length === 0) throw badRequest('No se enviaron descuentos para aplicar.');

        const conn = await conectar.getConnection();
        await conn.beginTransaction();
        try {
            const ids = [...new Set(descuentos.map((d) => Number(d.idLote)))];
            const filas = await conn.query(
                `SELECT l.idLote, l.estado, ${sqlDiasRestantes('l')} AS diasRestantes,
                        p.precio, p.nombreComercial
                 FROM lote l INNER JOIN producto p ON p.idProducto = l.idProducto
                 WHERE l.idLote IN (${ids.map(() => '?').join(', ')})`,
                ids
            );
            const precios = new Map<number, { precio: number; nombre: string; alerta: ReturnType<typeof buildAlertaVencimiento> }>(
                (filas as any[]).map((f: any) => [
                    num(f.idLote),
                    {
                        precio: num(f.precio),
                        nombre: f.nombreComercial,
                        alerta: buildAlertaVencimiento(Number(f.diasRestantes), { estado: f.estado }),
                    },
                ])
            );

            const posteriores = new Map<number, IDescuentoLoteInput>();
            for (const descuento of descuentos) {
                const idLote = Number(descuento.idLote);
                const producto = precios.get(idLote);
                if (!producto) throw notFound(`El lote #${idLote} no existe o no es válido.`);
                if (producto.alerta.nivel === 'vencido') {
                    throw badRequest(`No se puede descontar el lote #${idLote}: ${producto.alerta.advertencia}`);
                }
                if (producto.alerta.nivel === 'critico' && descuento.confirmarCritico !== true) {
                    throw badRequest(
                        `El lote #${idLote} es CRÍTICO (${producto.alerta.diasRestantes} días). ${producto.alerta.advertencia} ` +
                        `Confirma explícitamente con confirmarCritico: true para aplicar el descuento.`
                    );
                }

                const valor = num(descuento.valor);
                if (!Number.isFinite(valor) || valor < 0) {
                    throw badRequest(`El valor del descuento debe ser mayor o igual a 0 (lote #${idLote}).`);
                }
                if (descuento.tipoDescuento === 'porcentaje' && valor > 100) {
                    throw badRequest(`El porcentaje no puede superar 100% (lote #${idLote}).`);
                }
                if (descuento.tipoDescuento === 'monto' && valor > producto.precio) {
                    throw badRequest(
                        `El monto Bs ${valor.toFixed(2)} supera el precio de ${producto.nombre} (Bs ${producto.precio.toFixed(2)}).`
                    );
                }
                const fechaInicio = normalizarFecha(descuento.fechaInicio);
                const fechaFin = normalizarFecha(descuento.fechaFin);
                if (fechaInicio && fechaFin && fechaFin < fechaInicio) {
                    throw badRequest(`fechaFin no puede ser menor que fechaInicio (lote #${idLote}).`);
                }
                // Si un mismo idLote aparece dos veces, gana la última configuración.
                posteriores.set(idLote, { ...descuento, idLote, fechaInicio, fechaFin });
            }

            for (const d of posteriores.values()) {
                await conn.query(
                    `INSERT INTO descuentolote
                        (idLote, tipoDescuento, valor, fechaInicio, fechaFin, activo, motivo)
                     VALUES (?, ?, ?, ?, ?, ?, ?)
                     ON DUPLICATE KEY UPDATE
                        tipoDescuento = VALUES(tipoDescuento),
                        valor = VALUES(valor),
                        fechaInicio = VALUES(fechaInicio),
                        fechaFin = VALUES(fechaFin),
                        activo = VALUES(activo),
                        motivo = VALUES(motivo),
                        fechaModificacion = NOW()`,
                    [
                        d.idLote,
                        d.tipoDescuento,
                        num(d.valor),
                        d.fechaInicio ?? null,
                        d.fechaFin ?? null,
                        d.activo ? 1 : 0,
                        d.motivo?.trim() || null,
                    ]
                );
            }

            await conn.commit();
            return posteriores.size;
        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }
    },

    /** Activar / desactivar campañas existentes sin borrar el registro. */
    async setActivo(idsLote: number[], activo: boolean): Promise<number> {
        const ids = [...new Set(idsLote.map(Number))];
        if (ids.length === 0) throw badRequest('Debe seleccionar al menos un lote.');
        const result = await conectar.query(
            `UPDATE descuentolote SET activo = ?, fechaModificacion = NOW()
             WHERE idLote IN (${ids.map(() => '?').join(', ')})`,
            [activo ? 1 : 0, ...ids]
        );
        return num((result as any).affectedRows);
    },

    /** Borrar definitivamente la campaña de los lotes indicados. */
    async eliminar(idsLote: number[]): Promise<number> {
        const ids = [...new Set(idsLote.map(Number))];
        if (ids.length === 0) throw badRequest('Debe seleccionar al menos un lote.');
        const result = await conectar.query(
            `DELETE FROM descuentolote WHERE idLote IN (${ids.map(() => '?').join(', ')})`,
            ids
        );
        return num((result as any).affectedRows);
    },
};

export { DataDescuentoLote };
export default DataDescuentoLote;
