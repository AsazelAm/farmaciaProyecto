import { type NivelAlertaVencimiento } from '../Services/VencimientoService';
export interface IFiltrosAlertasVencimiento {
    nivel?: NivelAlertaVencimiento;
    busqueda?: string;
    pagina?: number;
    porPagina?: number;
    limite?: number;
}
declare const DataAlertasVencimiento: {
    /** Contadores por nivel + lotes más urgentes para campana y dashboards. */
    resumen(limite?: number): Promise<{
        porNivel: Record<string, {
            totalLotes: number;
            unidades: number;
        }>;
        totalLotes: number;
        vencidos: number;
        criticos: number;
        criticosYVencidos: number;
        topUrgentes: any[];
    }>;
    /** Listado filtrable por nivel de alerta y búsqueda de producto/lote. */
    listar(filtros?: IFiltrosAlertasVencimiento): Promise<{
        data: any[];
        total: number;
    }>;
};
export { DataAlertasVencimiento };
export default DataAlertasVencimiento;
