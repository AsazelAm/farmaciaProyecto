export interface IVentaFiltros {
    estado?: 'pendiente' | 'completado' | 'cancelado' | 'devuelto_parcial' | 'devuelto_total';
    idCliente?: number;
    idUsuario?: number;
    idSucursal?: number;
    fechaDesde?: string;
    fechaHasta?: string;
    pagina?: number;
    porPagina?: number;
}
/** `descuento` es el descuento MANUAL de la línea (monto total, no unitario). */
export interface IDetalleVentaInput {
    idProducto: number;
    idLote?: number;
    cantidad: number;
    precioUnitario: number;
    descuento: number;
}
export interface IVentaInput {
    idCliente: number;
    idSucursal: number;
    tipoPago?: string;
    descuentoTotal: number;
    subtotal: number;
    total: number;
    /** Tasa de impuesto declarada por el POS (0.13). El backend recalcula los totales con ella. */
    tasaImpuesto?: number;
    observaciones?: string;
    detalles: IDetalleVentaInput[];
}
declare const DataVenta: {
    listar(filtros: IVentaFiltros): Promise<{
        data: any[];
        total: number;
    }>;
    obtenerPorId(idVenta: number): Promise<any>;
    crear(datos: IVentaInput, idUsuario: number): Promise<number>;
    completar(idVenta: number): Promise<boolean>;
    cambiarAPendiente(idVenta: number): Promise<boolean>;
    anular(idVenta: number, motivo?: string, idUsuario?: number): Promise<boolean>;
    actualizar(idVenta: number, datos: IVentaInput): Promise<boolean>;
    emitirRecibo(idVenta: number): Promise<{
        idRecibo: number;
        numeroRecibo: string;
    }>;
    VerificarStockLote(idLote: number, cantidad: number): Promise<{
        disponible: boolean;
        stock: number;
        estado?: undefined;
        diasRestantes?: undefined;
        alertaVencimiento?: undefined;
    } | {
        disponible: boolean;
        stock: number;
        estado: any;
        diasRestantes: any;
        alertaVencimiento: any;
    }>;
    AlertaFEFO(idProducto: number, idLote: number): Promise<{
        existe: boolean;
        cumpleFEFO: boolean;
        mensaje: string;
        idLote?: undefined;
        codigo?: undefined;
        numeroLote?: undefined;
        stock?: undefined;
        fechaVencimiento?: undefined;
        diasRestantes?: undefined;
        alertaVencimiento?: undefined;
        idLoteFEFO?: undefined;
        numeroLoteFEFO?: undefined;
        fechaVencimientoFEFO?: undefined;
        diasRestantesFEFO?: undefined;
        stockLoteFEFO?: undefined;
        diasDiferencia?: undefined;
    } | {
        existe: boolean;
        cumpleFEFO: boolean;
        idLote: number;
        codigo: any;
        numeroLote: any;
        stock: number;
        fechaVencimiento: any;
        diasRestantes: number;
        alertaVencimiento: import("../Services/VencimientoService").IAlertaVencimiento;
        idLoteFEFO: number;
        numeroLoteFEFO: any;
        fechaVencimientoFEFO: any;
        diasRestantesFEFO: number;
        stockLoteFEFO: number;
        diasDiferencia: number;
        mensaje: string;
    }>;
    LotesDisponiblesPorProducto(idProducto: number): Promise<any[]>;
    /**
     * Bloqueo explícito de lotes vencidos aunque `lote.estado` siga siendo 'activo'.
     * Se ejecuta ANTES del reparto FEFO y de cualquier descuento.
     */
    ValidarLotesVencidos(detalles: {
        idLote?: number;
    }[]): Promise<{
        idLote: number;
        codigo: any;
        numeroLote: any;
        estadoEnBD: any;
        diasRestantes: any;
        alertaVencimiento: any;
        mensaje: string;
    }>;
    ValidarFEFODetalles(detalles: {
        idLote: number;
        cantidad: number;
    }[]): Promise<{
        idLote: number;
        numeroLote: any;
        codigo: any;
        noVendible: boolean;
        vencido: boolean;
        diasRestantes: any;
        alertaVencimiento: any;
        mensaje: string;
        idLoteFEFO?: undefined;
        numeroLoteFEFO?: undefined;
        diasRestantesFEFO?: undefined;
        stockRestanteFEFO?: undefined;
        diasDiferencia?: undefined;
    } | {
        idLote: number;
        numeroLote: any;
        codigo: any;
        noVendible: boolean;
        alertaVencimiento: any;
        mensaje: string;
        vencido?: undefined;
        diasRestantes?: undefined;
        idLoteFEFO?: undefined;
        numeroLoteFEFO?: undefined;
        diasRestantesFEFO?: undefined;
        stockRestanteFEFO?: undefined;
        diasDiferencia?: undefined;
    } | {
        idLote: number;
        numeroLote: any;
        codigo: any;
        diasRestantes: number;
        idLoteFEFO: number;
        numeroLoteFEFO: any;
        diasRestantesFEFO: number;
        stockRestanteFEFO: number;
        diasDiferencia: number;
        mensaje: string;
        noVendible?: undefined;
        vencido?: undefined;
        alertaVencimiento?: undefined;
    }>;
    estadisticas(): Promise<{
        porEstado: {
            estado: any;
            cantidad: number;
            monto: number;
        }[];
        totalMes: number;
        totalMesAnterior: number;
        porSucursal: {
            nombre: any;
            cantidad: number;
            monto: number;
        }[];
        masVendidos: {
            nombreGenerico: any;
            unidadesVendidas: number;
            monto: number;
        }[];
    }>;
};
export { DataVenta };
export default DataVenta;
