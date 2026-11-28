import { useDeferredValue, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BadgePercent,
  ChevronLeft,
  ChevronRight,
  Package,
  Search,
  Trash2,
} from "lucide-react";

import {
  GetAlertasVencimientoApi,
  GetResumenAlertasVencimientoApi,
} from "../../../Api/AlertasVencimientoApi";
import BadgeVencimiento from "../../../Components/Alertas/BadgeVencimiento";
import {
  COLOR_ALERTA_VENCIMIENTO,
  ETIQUETA_ALERTA_VENCIMIENTO,
  NIVELES_ALERTA_VENCIMIENTO,
  type AlertaVencimientoLoteType,
  type NivelAlertaVencimiento,
} from "../../../types";

const C = { dark: "#4A1A6E", medium: "#7B3FA0", light: "#F3EBF9", border: "#D8B4F0", text: "#2D0A47" };
const GRADIENT = `linear-gradient(135deg, ${C.dark}, ${C.medium})`;
const POR_PAGINA = 20;
const inputBase =
  "w-full rounded-xl border-2 bg-white px-3 py-2 text-sm font-medium outline-none transition-all " +
  "placeholder:text-gray-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100";

function urlsPorRol(pathname: string) {
  if (pathname.startsWith("/DashboardEncargadoInventario")) {
    return {
      base: "/DashboardEncargadoInventario",
      lotes: "/DashboardEncargadoInventario/Lote",
      descuentos: "/DashboardEncargadoInventario/Descuentos",
      bajas: "/DashboardEncargadoInventario/BajasLotesVencidos",
    };
  }
  if (pathname.startsWith("/DashboardVendedorFarmaceutico")) {
    return {
      base: "/DashboardVendedorFarmaceutico",
      lotes: "/DashboardVendedorFarmaceutico/Venta",
      descuentos: "/DashboardVendedorFarmaceutico/Venta",
      bajas: "/DashboardVendedorFarmaceutico/Venta",
    };
  }
  return {
    base: "/Dashboard",
    lotes: "/Dashboard/Lote",
    descuentos: "/Dashboard/Descuentos",
    bajas: "/Dashboard/BajasLotesVencidos",
  };
}

export default function AlertasVencimiento() {
  const { pathname } = useLocation();
  const urls = urlsPorRol(pathname);

  const [busqueda, setBusqueda] = useState("");
  const busquedaDiferida = useDeferredValue(busqueda);
  const [nivel, setNivel] = useState<NivelAlertaVencimiento | "todos">("todos");
  const [pagina, setPagina] = useState(1);

  const resumenQ = useQuery({
    queryKey: ["alertasVencimiento", "resumen", "pagina"],
    queryFn: () => GetResumenAlertasVencimientoApi(5),
    staleTime: 1000 * 30,
  });

  const listadoQ = useQuery({
    queryKey: ["alertasVencimiento", "listado", busquedaDiferida, nivel, pagina],
    queryFn: () =>
      GetAlertasVencimientoApi({
        busqueda: busquedaDiferida.trim() || undefined,
        nivel: nivel === "todos" ? undefined : nivel,
        pagina,
        porPagina: POR_PAGINA,
      }),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 20,
  });

  const lotes: AlertaVencimientoLoteType[] = listadoQ.data?.data ?? [];
  const total = listadoQ.data?.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  return (
    <div className="min-h-screen p-4 lg:p-6">
      <header
        className="relative mb-5 overflow-hidden rounded-2xl px-5 py-4 text-white shadow-md"
        style={{ background: GRADIENT }}
      >
        <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full bg-white/5" />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-white/15 p-2.5"><AlertTriangle className="h-6 w-6" /></span>
            <div>
              <h1 className="text-xl font-bold">Alertas de vencimiento</h1>
              <p className="text-xs text-white/80">
                Clasificación dinámica calculada en el servidor (FEFO, descuentos y mermas)
              </p>
            </div>
          </div>
          <Link
            to={urls.base}
            className="rounded-xl border border-white/30 px-3 py-1.5 text-xs font-bold hover:bg-white/10"
          >
            Volver al panel
          </Link>
        </div>
      </header>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {NIVELES_ALERTA_VENCIMIENTO.map((nivelCard) => {
          const color = COLOR_ALERTA_VENCIMIENTO[nivelCard];
          const item = resumenQ.data?.porNivel?.[nivelCard] ?? { totalLotes: 0, unidades: 0 };
          return (
            <button
              key={nivelCard}
              type="button"
              onClick={() => { setNivel(nivelCard); setPagina(1); }}
              className="rounded-2xl border bg-white p-4 text-left shadow-sm transition-all hover:scale-[1.02]"
              style={{ borderColor: color.border, background: nivel === nivelCard ? color.bg : "#fff" }}
            >
              <p className="text-2xl font-extrabold leading-none" style={{ color: color.text }}>
                {item.totalLotes}
              </p>
              <p className="mt-1 text-xs font-bold" style={{ color: color.text }}>
                {ETIQUETA_ALERTA_VENCIMIENTO[nivelCard]}
              </p>
              <p className="text-[10px] text-gray-500">{item.unidades} unidades</p>
            </button>
          );
        })}
      </div>

      <section className="mb-4 rounded-2xl border bg-white p-4 shadow-sm" style={{ borderColor: C.border }}>
        <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_260px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }}
              placeholder="Buscar por producto, código de barras o lote"
              className={`${inputBase} pl-9`}
              style={{ borderColor: C.border, color: C.text }}
            />
          </div>
          <select
            value={nivel}
            onChange={(e) => { setNivel(e.target.value as NivelAlertaVencimiento | "todos"); setPagina(1); }}
            className={inputBase}
            style={{ borderColor: C.border, color: C.text }}
            aria-label="Filtrar por nivel de alerta"
          >
            <option value="todos">Todos los niveles</option>
            {NIVELES_ALERTA_VENCIMIENTO.map((n) => (
              <option key={n} value={n}>{ETIQUETA_ALERTA_VENCIMIENTO[n]}</option>
            ))}
          </select>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm" style={{ borderColor: C.border }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-[11px] font-bold uppercase tracking-wider text-white" style={{ background: GRADIENT }}>
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Lote</th>
                <th className="px-4 py-3">Vencimiento</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3">Alerta</th>
                <th className="px-4 py-3">Descuento</th>
                <th className="px-4 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {listadoQ.isLoading ? (
                <tr><td colSpan={7} className="py-14 text-center text-gray-400">Cargando alertas…</td></tr>
              ) : listadoQ.isError ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-red-600">
                    {listadoQ.error instanceof Error ? listadoQ.error.message : "Error al cargar las alertas"}
                  </td>
                </tr>
              ) : lotes.length === 0 ? (
                <tr><td colSpan={7} className="py-14 text-center text-gray-400">No hay lotes con estos filtros.</td></tr>
              ) : (
                lotes.map((lote) => (
                  <tr key={lote.idLote} className="transition-colors hover:bg-purple-50/50">
                    <td className="px-4 py-3">
                      <p className="font-semibold" style={{ color: C.text }}>{lote.nombreComercial}</p>
                      <p className="text-xs text-gray-400">{lote.codigoBarra}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold" style={{ color: C.text }}>{lote.numeroLote}</p>
                      <p className="text-xs text-gray-400">{lote.codigo}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      {lote.fechaVencimiento}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <p className="font-bold" style={{ color: C.text }}>{lote.stockDisponible}</p>
                      <p className="text-xs text-gray-400">de {lote.stock}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <BadgeVencimiento alerta={lote.alertaVencimiento} />
                        <p className="max-w-[240px] text-[10px] text-gray-400" title={lote.alertaVencimiento.advertencia}>
                          {lote.alertaVencimiento.advertencia}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {lote.descuentoVigente ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700">
                          <BadgePercent className="h-3 w-3" /> Bs {lote.descuentoUnitario.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-gray-400">Sin campaña</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <Link to={urls.lotes} title="Ver lotes" className="rounded-lg p-2 text-purple-600 hover:bg-purple-100">
                          <Package className="h-4 w-4" />
                        </Link>
                        <Link to={urls.descuentos} title="Ver descuentos" className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-100">
                          <BadgePercent className="h-4 w-4" />
                        </Link>
                        <Link to={urls.bajas} title="Gestionar mermas" className="rounded-lg p-2 text-red-500 hover:bg-red-100">
                          <Trash2 className="h-4 w-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-xs text-gray-500" style={{ borderColor: C.light }}>
          <span>{total} lote(s) · página {pagina} de {totalPaginas}</span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagina <= 1}
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
              className="rounded-lg border-2 p-1.5 disabled:opacity-30"
              style={{ borderColor: C.border, color: C.dark }}
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={pagina >= totalPaginas}
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              className="rounded-lg border-2 p-1.5 disabled:opacity-30"
              style={{ borderColor: C.border, color: C.dark }}
              aria-label="Página siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
