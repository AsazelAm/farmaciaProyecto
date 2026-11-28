import api from "../lib/Axios";
import { isAxiosError } from "axios";
import {
  AlertasVencimientoResponseSchema,
  ResumenAlertasVencimientoSchema,
  type AlertasVencimientoResponseType,
  type IAlertasVencimientoFiltros,
  type ResumenAlertasVencimientoType,
} from "../types";

function mensajeError(error: unknown, fallback: string): string {
  if (isAxiosError(error) && error.response) {
    const data = error.response.data as { message?: string; error?: string } | undefined;
    return data?.message || data?.error || fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

/** GET /alertas-vencimiento/resumen: contadores por nivel + lotes urgentes. */
export async function GetResumenAlertasVencimientoApi(
  limite = 10
): Promise<ResumenAlertasVencimientoType> {
  try {
    const { data } = await api.get("/alertas-vencimiento/resumen", { params: { limite } });
    const respuesta = ResumenAlertasVencimientoSchema.safeParse(data);
    if (respuesta.success) return respuesta.data;
    console.warn("Zod parse warning (resumen alertas):", respuesta.error);
    return data as ResumenAlertasVencimientoType;
  } catch (error) {
    throw new Error(mensajeError(error, "Error al obtener el resumen de vencimientos"));
  }
}

/** GET /alertas-vencimiento: listado filtrable y paginado. */
export async function GetAlertasVencimientoApi(
  filtros: IAlertasVencimientoFiltros = {}
): Promise<AlertasVencimientoResponseType> {
  try {
    const { data } = await api.get("/alertas-vencimiento", { params: filtros });
    const respuesta = AlertasVencimientoResponseSchema.safeParse(data);
    if (respuesta.success) return respuesta.data;
    console.warn("Zod parse warning (alertas):", respuesta.error);
    return data as AlertasVencimientoResponseType;
  } catch (error) {
    throw new Error(mensajeError(error, "Error al obtener las alertas de vencimiento"));
  }
}
