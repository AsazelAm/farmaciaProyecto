import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bell, ChevronRight, X } from "lucide-react";

import { GetResumenAlertasVencimientoApi } from "../../Api/AlertasVencimientoApi";
import BadgeVencimiento from "./BadgeVencimiento";

/** Campana global disponible en los tres layouts por rol. */
export default function CampanaAlertasVencimiento() {
  const [abierta, setAbierta] = useState(false);
  const { pathname } = useLocation();

  const ruta = pathname.startsWith("/DashboardEncargadoInventario")
    ? "/DashboardEncargadoInventario/AlertasVencimiento"
    : pathname.startsWith("/DashboardVendedorFarmaceutico")
      ? "/DashboardVendedorFarmaceutico/AlertasVencimiento"
      : "/Dashboard/AlertasVencimiento";

  const { data } = useQuery({
    queryKey: ["alertasVencimiento", "resumen", "campana"],
    queryFn: () => GetResumenAlertasVencimientoApi(5),
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  });

  const urgentes = data?.criticosYVencidos ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAbierta((v) => !v)}
        aria-label="Alertas de vencimiento"
        aria-expanded={abierta}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#D8B4F0] bg-white text-[#4A1A6E] shadow-sm transition-all hover:bg-[#F3EBF9]"
      >
        <Bell className="h-5 w-5" />
        {urgentes > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow">
            {urgentes > 99 ? "99+" : urgentes}
          </span>
        )}
      </button>

      {abierta && (
        <>
          <button
            type="button"
            aria-label="Cerrar alertas"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setAbierta(false)}
          />
          <div className="absolute right-0 top-12 z-50 w-[min(90vw,360px)] overflow-hidden rounded-2xl border border-[#D8B4F0] bg-white shadow-2xl">
            <header className="flex items-center justify-between bg-gradient-to-br from-[#4A1A6E] to-[#7B3FA0] px-4 py-3 text-white">
              <div>
                <p className="text-sm font-bold">Vencimientos</p>
                <p className="text-[11px] text-purple-100">
                  {urgentes} lote{urgentes === 1 ? "" : "s"} requieren atención
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAbierta(false)}
                className="rounded-lg p-1 transition-colors hover:bg-white/15"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <div className="max-h-80 divide-y divide-gray-100 overflow-y-auto">
              {(data?.topUrgentes ?? []).length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-gray-400">
                  No hay lotes con alerta.
                </p>
              ) : (
                data!.topUrgentes.slice(0, 5).map((lote) => (
                  <div key={lote.idLote} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-[#2D0A47]">
                        {lote.numeroLote} · {lote.nombreComercial}
                      </p>
                      <BadgeVencimiento alerta={lote.alertaVencimiento} compacto />
                    </div>
                    <p
                      className="mt-0.5 truncate text-[10px] text-gray-400"
                      title={lote.alertaVencimiento.advertencia}
                    >
                      {lote.alertaVencimiento.advertencia}
                    </p>
                  </div>
                ))
              )}
            </div>
            <Link
              to={ruta}
              onClick={() => setAbierta(false)}
              className="flex items-center justify-center gap-1 border-t border-[#F3EBF9] px-4 py-3 text-xs font-bold text-[#7B3FA0] hover:bg-[#FBF8FE]"
            >
              Ver panel completo <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
