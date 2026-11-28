import conectar from '../config/db';
import {
    CONDICION_DESCUENTO_VIGENTE,
    SQL_DESCUENTO_UNITARIO,
} from './DescuentoLoteModels';
import {
    conAlertaVencimiento,
    sqlNivelVencimiento,
    type NivelAlertaVencimiento,
} from '../Services/VencimientoService';

// ============================================================================
// Alertas de vencimiento: contadores globales y listado filtrable.
// Toda la clasificación viene de VencimientoService (SQL + normalización JS).
// ============================================================================

export interface IFiltrosAlertasVencimiento {
    nivel?: NivelAlertaVencimiento;
    busqueda?: string;
    pagina?: number;
    porPagina?: number;
    limite?: number;
}

const num = (valor: unknown): number => Number(valor ?? 0);

/** Reservas activas de merma (mismo criterio que ventas y descuentos). */
const SQL_STOCK_DISPONIBLE = (alias: string) => `
    GREATEST(${alias}.stock - COALESCE((
        SELECT SUM(b.cantidadAfectada) FROM mermalote b
        WHERE b.idLote = ${alias}.idLote AND b.estado IN ('pendiente','aprobada')
    ), 0), 0)`;

const SELECT_BASE = `
    SELECT
        l.idLote, l.codigo, l.numeroLote, l.estado, l.stock,
        ${SQL_STOCK_DISPONIBLE('l')} AS stockDisponible,
        DATE_FORMAT(l.fechaVencimiento, '%Y-%m-%d') AS fechaVencimiento,
        DATEDIFF(l.fechaVencimiento, CURDATE()) AS diasRestantes,
        ${sqlNivelVencimiento('l')} AS nivel,
        p.idProducto, p.nombreComercial, p.codigoBarra, p.precio AS precioProducto,
        dl.idDescuentoLote, dl.tipoDescuento, dl.valor AS valorDescuento,
        CASE WHEN ${CONDICION_DESCUENTO_VIGENTE}
             THEN ${SQL_DESCUENTO_UNITARIO} ELSE 0 END AS descuentoUnitario,
        CASE WHEN ${CONDICION_DESCUENTO_VIGENTE} THEN 1 ELSE 0 END AS descuentoVigente
    FROM lote l
    INNER JOIN producto p ON p.idProducto = l.idProducto
    LEFT JOIN descuentolote dl ON dl.idLote = l.idLote
    WHERE l.stock > 0
`;

function normalizar(fila: any) {
    return {
        ...conAlertaVencimiento(fila, { stock: fila.stockDisponible, estado: fila.estado }),
        nivelAlerta: fila.nivel,
        stock: num(fila.stock),
        stockDisponible: num(fila.stockDisponible),
        precioProducto: num(fila.precioProducto),
        descuentoUnitario: num(fila.descuentoUnitario),
        descuentoVigente: num(fila.descuentoVigente) === 1,
        idDescuentoLote: fila.idDescuentoLote == null ? null : num(fila.idDescuentoLote),
    };
}

const DataAlertasVencimiento = {
    /** Contadores por nivel + lotes más urgentes para campana y dashboards. */
    async resumen(limite = 10) {
        const conn = await conectar.getConnection();
        try {
            const filasConNivel = `
                SELECT
                    ${sqlNivelVencimiento('l')} AS nivel,
                    l.stock,
                    l.idLote,
                    DATEDIFF(l.fechaVencimiento, CURDATE()) AS diasRestantes
                FROM lote l
                WHERE l.stock > 0
            `;
            const [conteos, urgentes] = await Promise.all([
                conn.query(
                    `SELECT nivel, COUNT(*) AS totalLotes, COALESCE(SUM(stock), 0) AS unidades
                     FROM (${filasConNivel}) x GROUP BY nivel`
                ),
                conn.query(
                    `${SELECT_BASE}
                     ORDER BY CASE WHEN DATEDIFF(l.fechaVencimiento, CURDATE()) < 0 THEN 0 ELSE 1 END,
                              DATEDIFF(l.fechaVencimiento, CURDATE()) ASC, l.idLote ASC
                     LIMIT ?`,
                    [Math.min(100, Math.max(1, num(limite) || 10))]
                ),
            ]);

            const porNivel: Record<string, { totalLotes: number; unidades: number }> = {
                vencido: { totalLotes: 0, unidades: 0 },
                critico: { totalLotes: 0, unidades: 0 },
                alerta_descuento: { totalLotes: 0, unidades: 0 },
                preventivo: { totalLotes: 0, unidades: 0 },
                normal: { totalLotes: 0, unidades: 0 },
            };
            for (const fila of conteos as any[]) {
                porNivel[String(fila.nivel)] = {
                    totalLotes: num(fila.totalLotes),
                    unidades: num(fila.unidades),
                };
            }

            const totalLotes = Object.values(porNivel).reduce((acc, n) => acc + n.totalLotes, 0);
            return {
                porNivel,
                totalLotes,
                vencidos: porNivel.vencido.totalLotes,
                criticos: porNivel.critico.totalLotes,
                criticosYVencidos: porNivel.vencido.totalLotes + porNivel.critico.totalLotes,
                topUrgentes: (urgentes as any[]).map(normalizar),
            };
        } finally {
            conn.release();
        }
    },

    /** Listado filtrable por nivel de alerta y búsqueda de producto/lote. */
    async listar(filtros: IFiltrosAlertasVencimiento = {}) {
        const conn = await conectar.getConnection();
        try {
            const params: any[] = [];
            const termino = typeof filtros.busqueda === 'string' ? filtros.busqueda.trim() : '';
            let sql = SELECT_BASE;
            if (termino) {
                const like = `%${termino}%`;
                sql = SELECT_BASE.replace(
                    'WHERE l.stock > 0',
                    `WHERE l.stock > 0 AND (l.codigo LIKE ? OR l.numeroLote LIKE ? OR p.nombreComercial LIKE ? OR p.codigoBarra LIKE ?)`
                );
                params.push(like, like, like, like);
            }
            if (filtros.nivel) sql += ` HAVING nivel = ?`;
            if (filtros.nivel) params.push(filtros.nivel);

            const porPagina = Math.min(500, Math.max(1, num(filtros.porPagina) || 50));
            const pagina = Math.max(1, num(filtros.pagina) || 1);
            const filas = await conn.query(`${sql}
                ORDER BY CASE WHEN DATEDIFF(l.fechaVencimiento, CURDATE()) < 0 THEN 0 ELSE 1 END,
                         DATEDIFF(l.fechaVencimiento, CURDATE()) ASC, l.idLote ASC
                LIMIT ? OFFSET ?`, [...params, porPagina, (pagina - 1) * porPagina]);

            const conteo = await conn.query(`SELECT COUNT(*) AS total FROM (${sql}) x`, params);
            return { data: (filas as any[]).map(normalizar), total: num((conteo as any[])[0]?.total) };
        } finally {
            conn.release();
        }
    },
};

export { DataAlertasVencimiento };
export default DataAlertasVencimiento;
