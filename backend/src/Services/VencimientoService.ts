// ============================================================================
// Servicio centralizado de alertas de vencimiento
// ÚNICA fuente de verdad para clasificar lotes. No agrega columnas a la BD:
// los días se calculan siempre con DATEDIFF(fechaVencimiento, CURDATE()) en SQL
// (fecha del servidor de BD) o, cuando no hay SQL, con componentes de fecha
// locales (nunca toISOString, que desplaza el día según la zona horaria).
// ============================================================================

export type NivelAlertaVencimiento =
    | 'vencido'
    | 'critico'
    | 'alerta_descuento'
    | 'preventivo'
    | 'normal';

export interface IAlertaVencimiento {
    nivel: NivelAlertaVencimiento;
    diasRestantes: number | null;
    etiqueta: string;
    puedeVenderse: boolean;
    elegibleParaDescuento: boolean;
    advertencia: string;
}

export const NIVELES_ALERTA_VENCIMIENTO: NivelAlertaVencimiento[] = [
    'vencido',
    'critico',
    'alerta_descuento',
    'preventivo',
    'normal',
];

/** Días enteros entre dos fechas YYYY-MM-DD sin conversiones de zona horaria. */
export function fechaServidor(): string {
    const hoy = new Date();
    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
}

export function diasRestantesDesdeFecha(
    fechaVencimiento: string | Date,
    fechaReferencia: string = fechaServidor()
): number {
    const partes = (valor: string | Date): number[] =>
        String(valor)
            .slice(0, 10)
            .split('-')
            .map((p) => Number(p));
    const [anio, mes, dia] = partes(fechaVencimiento);
    const [refAnio, refMes, refDia] = partes(fechaReferencia);
    const fin = Date.UTC(anio, mes - 1, dia);
    const inicio = Date.UTC(refAnio, refMes - 1, refDia);
    return Math.round((fin - inicio) / 86_400_000);
}

/** Clasificación escalonada. Acepta null para productos sin lotes con stock. */
export function clasificarVencimiento(diasRestantes: number | null): NivelAlertaVencimiento {
    if (diasRestantes === null || !Number.isFinite(diasRestantes)) return 'normal';
    if (diasRestantes < 0) return 'vencido';
    if (diasRestantes <= 30) return 'critico';
    if (diasRestantes <= 90) return 'alerta_descuento';
    if (diasRestantes <= 120) return 'preventivo';
    return 'normal';
}

const ETIQUETAS: Record<NivelAlertaVencimiento, string> = {
    vencido: 'Vencido',
    critico: 'Crítico',
    alerta_descuento: 'Alerta de descuento',
    preventivo: 'Preventivo',
    normal: 'Normal',
};

/**
 * Construye el objeto alertaVencimiento usado en TODAS las respuestas de lotes.
 * `stock`/`estado` son opcionales: si se envían, endurecen los permisos.
 * `elegibleParaDescuento` significa "dentro de la ventana recomendada (0..90d)";
 * el nivel crítico es elegible pero exige confirmación explícita.
 */
export function buildAlertaVencimiento(
    diasRestantes: number | null,
    contexto: { stock?: number | null; estado?: string | null } = {}
): IAlertaVencimiento {
    const nivel = clasificarVencimiento(diasRestantes);
    const sinStock = contexto.stock !== undefined && contexto.stock !== null && Number(contexto.stock) <= 0;
    const estado = contexto.estado ?? null;
    const estadoBloquea = estado !== null && estado !== 'activo';
    const puedeVenderse =
        diasRestantes !== null && diasRestantes >= 0 && !sinStock && !estadoBloquea;

    if (diasRestantes !== null && !Number.isFinite(diasRestantes)) {
        return {
            nivel: 'normal',
            diasRestantes: null,
            etiqueta: ETIQUETAS.normal,
            puedeVenderse: false,
            elegibleParaDescuento: false,
            advertencia: 'Fecha de vencimiento no válida.',
        };
    }

    const advertencia = (() => {
        switch (nivel) {
            case 'vencido':
                return 'Lote vencido: bloqueado para venta y descuentos; enviar a merma.';
            case 'critico':
                return `Vence en ${diasRestantes} día(s): máxima prioridad de salida; requiere confirmación explícita para descontar.`;
            case 'alerta_descuento':
                return `Vence en ${diasRestantes} día(s): ventana recomendada para aplicar descuento.`;
            case 'preventivo':
                return `Vence en ${diasRestantes} día(s): seguimiento temprano.`;
            default:
                return diasRestantes === null
                    ? 'Sin lotes con stock disponible.'
                    : 'Sin alerta de vencimiento.';
        }
    })();

    return {
        nivel,
        diasRestantes,
        etiqueta: ETIQUETAS[nivel],
        puedeVenderse,
        elegibleParaDescuento:
            puedeVenderse && diasRestantes !== null && diasRestantes >= 0 && diasRestantes <= 90,
        advertencia,
    };
}

/** Agrega diasRestantes + alertaVencimiento a una fila de lote sin perder campos. */
export function conAlertaVencimiento<T extends Record<string, any>>(
    fila: T,
    contexto: { stock?: number | null; estado?: string | null } = {}
): T & { diasRestantes: number | null; alertaVencimiento: IAlertaVencimiento } {
    const valor = fila.diasRestantes ?? fila.diasParaVencer;
    const diasRestantes =
        valor === undefined || valor === null || valor === ''
            ? fila.fechaVencimiento
                ? diasRestantesDesdeFecha(String(fila.fechaVencimiento))
                : null
            : Number(valor);

    return {
        ...fila,
        diasRestantes,
        alertaVencimiento: buildAlertaVencimiento(diasRestantes, {
            stock: contexto.stock ?? fila.stockDisponible ?? fila.stock,
            estado: contexto.estado ?? fila.estado,
        }),
    };
}

/** true cuando el lote ya venció aunque su estado en BD siga siendo 'activo'. */
export function esLoteVencido(fila: { diasRestantes?: unknown; diasParaVencer?: unknown; fechaVencimiento?: unknown }): boolean {
    const valor = fila.diasRestantes ?? fila.diasParaVencer;
    const dias =
        valor === undefined || valor === null || valor === ''
            ? fila.fechaVencimiento
                ? diasRestantesDesdeFecha(String(fila.fechaVencimiento))
                : 0
            : Number(valor);
    return dias < 0;
}

// ── Fragmentos SQL reutilizables (alias siempre interno, no viene del cliente) ─
export const sqlDiasRestantes = (alias: string): string =>
    `DATEDIFF(${alias}.fechaVencimiento, CURDATE())`;

export const sqlNivelVencimiento = (alias: string): string => `
    CASE
        WHEN DATEDIFF(${alias}.fechaVencimiento, CURDATE()) < 0 THEN 'vencido'
        WHEN DATEDIFF(${alias}.fechaVencimiento, CURDATE()) <= 30 THEN 'critico'
        WHEN DATEDIFF(${alias}.fechaVencimiento, CURDATE()) <= 90 THEN 'alerta_descuento'
        WHEN DATEDIFF(${alias}.fechaVencimiento, CURDATE()) <= 120 THEN 'preventivo'
        ELSE 'normal'
    END
`;

export default {
    buildAlertaVencimiento,
    clasificarVencimiento,
    conAlertaVencimiento,
    diasRestantesDesdeFecha,
    esLoteVencido,
    fechaServidor,
    sqlDiasRestantes,
    sqlNivelVencimiento,
};
