import { type NivelAlertaVencimiento } from '../Services/VencimientoService';
export interface IFiltrosInventario {
    idLaboratorio?: number | null;
    idTipoProducto?: number | null;
    busqueda?: string | null;
    soloConStock?: boolean;
    nivelAlerta?: NivelAlertaVencimiento;
}
declare function idValido(valor: any): number | null;
declare const DataReporteInventario: {
    getParametros(): Promise<{
        laboratorios: {
            idLaboratorio: number;
            nombre: any;
        }[];
        tiposProducto: {
            idTipoProd: number;
            nombre: any;
        }[];
    }>;
    getDatos(filtros: IFiltrosInventario): Promise<{
        parametros: {
            idLaboratorio: number;
            idTipoProducto: number;
            busqueda: string;
            soloConStock: boolean;
        };
        lotes: any[];
        resumen: {
            totalLotes: number;
            totalUnidades: any;
            valorTotal: any;
            porTipoProducto: {
                tipoProducto: string;
                lotes: number;
                unidades: number;
                valor: number;
            }[];
            porLaboratorio: {
                laboratorio: string;
                lotes: number;
                unidades: number;
                valor: number;
            }[];
            porProducto: {
                idProducto: number;
                producto: string;
                lotes: number;
                unidades: number;
                valor: number;
            }[];
        };
    }>;
};
export default DataReporteInventario;
export { idValido };
