import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BellRing, ChevronRight, RefreshCw } from "lucide-react";

import { GetResumenAlertasVencimientoApi } from "../../Api/AlertasVencimientoApi";
import {
  COLOR_ALERTA_VENCIMIENTO,
  ETIQUETA_ALERTA_VENCIMIENTO,
  NIVELES_ALERTA_VENCIMIENTO,
  type NivelAlertaVencimiento,
} from "../../types";
import BadgeVencimiento from "./BadgeVencimiento";

interface PanelAlertasVencimientoProps {
  compacto?: boolean;
  limite?: number;
  ruta?: string;
}

/** Panel reutilizable de alertas: se usa en los 3 dashboards y en la campana. */
export default function PanelAlertasVencimiento({
  compacto = false,
  limite = 8,
  ruta = "/Dashboard/AlertasVencimiento",
}: PanelAlertasVencimientoProps) {
  const { data, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ["alertasVencimiento", "resumen", limite],
    queryFn: () => GetResumenAlertasVencimientoApi(limite),
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  });

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-[#D8B4F0] bg-white p-5 text-sm text-gray-400 shadow-sm">
        Cargando alertas de vencimiento…
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        <p className="flex items-center gap-2 font-bold">
          <AlertTriangle className="h-4 w-4" /> No se pudieron cargar las alertas
        </p>
        <p className="mt-1 text-xs">
          {error instanceof Error ? error.message : "Intenta nuevamente más tarde."}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 inline-flex items-center gap-1 rounded-lg border border-red-300 px-2.5 py-1 text-xs font-bold hover:bg-red-100"
        >
          <RefreshCw className="h-3 w-3" /> Reintentar
        </button>
      </div>
    );
  }

  const niveles: NivelAlertaVencimiento[] = compacto
    ? ["vencido", "critico", "alerta_descuento"]
    : [...NIVELES_ALERTA_VENCIMIENTO];

  return (
    <section className="rounded-2xl border border-[#D8B4F0] bg-white p-5 shadow-sm">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-[#F3EBF9] p-2 text-[#4A1A6E]">
            <BellRing className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#2D0A47]">Alertas de vencimiento</h2>
            <p className="text-[11px] text-gray-500">
              Clasificación dinámica · {data.totalLotes} lotes con stock
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isFetching && <RefreshCw className="h-3.5 w-3.5 animate-spin text-purple-400" />}
          <Link
            to={ruta}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#7B3FA0] hover:underline"
          >
            Ver todas <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <div className={`mb-4 grid gap-2 ${compacto ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-5"}`}>
        {niveles.map((nivel) => {
          const color = COLOR_ALERTA_VENCIMIENTO[nivel];
          const item = data.porNivel?.[nivel] ?? { totalLotes: 0, unidades: 0 };
          return (
            <div
              key={nivel}
              className="rounded-xl border px-3 py-2"
              style={{ backgroundColor: color.bg, borderColor: color.border }}
            >
              <p className="text-xl font-extrabold leading-none" style={{ color: color.text }}>
                {item.totalLotes}
              </p>
              <p className="mt-1 text-[10px] font-bold" style={{ color: color.text }}>
                {ETIQUETA_ALERTA_VENCIMIENTO[nivel]}
              </p>
              {!compacto && (
                <p className="text-[10px] text-gray-500">{item.unidades} unidades</p>
              )}
            </div>
          );
        })}
      </div>

      {!compacto && (
        <div className="overflow-hidden rounded-xl border border-[#F3EBF9]">
          <div className="grid grid-cols-[1fr_auto_auto] gap-2 bg-[#FBF8FE] px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-gray-500">
            <span>Lote / Producto</span>
            <span className="text-right">Stock</span>
            <span className="text-right">Alerta</span>
          </div>
          {data.topUrgentes.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-gray-400">
              No hay lotes urgentes en este momento.
            </p>
          ) : (
            data.topUrgentes.slice(0, limite).map((lote) => (
              <div
                key={lote.idLote}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-2 border-t border-[#F3EBF9] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#2D0A47]">{lote.numeroLote}</p>
                  <p className="truncate text-[10px] text-gray-400">{lote.nombreComercial}</p>
                </div>
                <span className="text-right font-semibold text-gray-600">{lote.stockDisponible}</span>
                <BadgeVencimiento alerta={lote.alertaVencimiento} compacto />
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
