import api from "../lib/Axios";
import { isAxiosError } from "axios";
import {
  LotesDescuentoListSchema,
  DescuentoVigenteResponseSchema,
  DescuentosVigentesResponseSchema,
  type IDescuentoLoteFiltros,
  type DescuentoLoteInputType,
} from "../types";

function mensajeError(error: unknown, fallback: string): string {
  if (isAxiosError(error) && error.response) {
    const data = error.response.data as { message?: string; error?: string } | undefined;
    return data?.message || data?.error || fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

// ── GET: lotes vendibles ordenados FEFO con su descuento ────────────────────
export async function GetLotesParaDescuentoApi(filtros?: IDescuentoLoteFiltros) {
  try {
    const { data } = await api.get('/DescuentoLote/GetLotes', { params: filtros });
    const respuesta = LotesDescuentoListSchema.safeParse(data.data);
    if (!respuesta.success) {
      throw new Error("Error en la validación de datos de lotes con descuento");
    }
    return { data: respuesta.data, total: Number(data.total ?? respuesta.data.length) };
  } catch (error) {
    throw new Error(mensajeError(error, "Error al obtener los lotes"));
  }
}

// ── GET: descuento vigente de un lote (POS al elegir lote) ──────────────────
export async function GetDescuentoVigenteApi(idLote: number) {
  try {
    const { data } = await api.get(`/DescuentoLote/Vigente/${idLote}`);
    const respuesta = DescuentoVigenteResponseSchema.safeParse(data);
    if (!respuesta.success) {
      throw new Error("Error en la validación del descuento vigente");
    }
    return respuesta.data;
  } catch (error) {
    throw new Error(mensajeError(error, "Error al consultar el descuento vigente"));
  }
}

// ── POST: descuentos vigentes de varios lotes (carrito del POS) ─────────────
export async function GetDescuentosVigentesApi(idsLote: number[]) {
  try {
    const { data } = await api.post('/DescuentoLote/Vigentes', { idsLote });
    const respuesta = DescuentosVigentesResponseSchema.safeParse(data);
    if (!respuesta.success) {
      throw new Error("Error en la validación de descuentos vigentes");
    }
    return respuesta.data.descuentos;
  } catch (error) {
    throw new Error(mensajeError(error, "Error al consultar descuentos vigentes"));
  }
}

// ── POST: crear/actualizar descuentos (individual o masivo) ─────────────────
export async function ApplyDescuentosApi(descuentos: DescuentoLoteInputType[]) {
  try {
    const { data } = await api.post('/DescuentoLote/Apply', { descuentos });
    return data as { message: string; cantidad: number };
  } catch (error) {
    throw new Error(mensajeError(error, "Error al aplicar descuentos"));
  }
}

// ── PATCH: activar / desactivar sin borrar ──────────────────────────────────
export async function DesactivarDescuentosApi(idsLote: number[], activo: boolean) {
  try {
    const { data } = await api.patch('/DescuentoLote/Desactivar', { idsLote, activo });
    return data as { message: string; cantidad: number };
  } catch (error) {
    throw new Error(mensajeError(error, "Error al cambiar el estado de los descuentos"));
  }
}

// ── DELETE: limpiar campañas ────────────────────────────────────────────────
export async function EliminarDescuentosApi(idsLote: number[]) {
  try {
    const { data } = await api.delete('/DescuentoLote/Eliminar', { data: { idsLote } });
    return data as { message: string; cantidad: number };
  } catch (error) {
    throw new Error(mensajeError(error, "Error al eliminar descuentos"));
  }
}
