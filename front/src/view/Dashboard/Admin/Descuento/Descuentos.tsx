import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  BadgePercent,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Package,
  Pencil,
  Power,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";

import {
  DesactivarDescuentosApi,
  EliminarDescuentosApi,
  GetLotesParaDescuentoApi,
} from "../../../../Api/DescuentoApi";
import DescuentoFormModal from "../../../../Components/Descuento/DescuentoFormModal";
import BadgeVencimiento from "../../../../Components/Alertas/BadgeVencimiento";
import {
  type EstadoDescuentoFiltro,
  type LoteDescuentoType,
  type NivelAlertaVencimiento,
} from "../../../../types";

const C = {
  dark: "#4A1A6E",
  medium: "#7B3FA0",
  light: "#F3EBF9",
  border: "#D8B4F0",
  text: "#2D0A47",
};
const GRADIENT = `linear-gradient(135deg, ${C.dark}, ${C.medium})`;
const inputBase =
  "w-full rounded-xl border-2 bg-white px-3 py-2 text-sm font-medium outline-none transition-all " +
  "placeholder:text-gray-300 focus:border-purple-500 focus:ring-4 focus:ring-purple-100";

const Bs = (valor: number) => `Bs ${valor.toFixed(2)}`;

const POR_PAGINA = 25;

export default function Descuentos() {
  const queryClient = useQueryClient();

  const [busqueda, setBusqueda] = useState("");
  const busquedaDiferida = useDeferredValue(busqueda);
  const [nivelAlerta, setNivelAlerta] = useState<NivelAlertaVencimiento | "todos">("todos");
  const [estadoDescuento, setEstadoDescuento] = useState<EstadoDescuentoFiltro>("todos");
  const [pagina, setPagina] = useState(1);
  // Guardamos la fila completa, no sólo el id: así una selección masiva sigue
  // siendo válida aunque el usuario cambie de página o de filtros.
  const [seleccion, setSeleccion] = useState<Map<number, LoteDescuentoType>>(new Map());
  const [modalAbierto, setModalAbierto] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState<number[]>([]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["DescuentoLotes", busquedaDiferida, nivelAlerta, estadoDescuento, pagina],
    queryFn: () =>
      GetLotesParaDescuentoApi({
        busqueda: busquedaDiferida.trim() || undefined,
        nivelAlerta: nivelAlerta === "todos" ? undefined : nivelAlerta,
        estadoDescuento,
        pagina,
        porPagina: POR_PAGINA,
      }),
    staleTime: 1000 * 20,
  });

  const lotes = useMemo(() => data?.data ?? [], [data?.data]);
  const total = data?.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const lotesHabilitados = useMemo(
    () => lotes.filter((l) => l.alertaVencimiento?.puedeVenderse !== false),
    [lotes]
  );

  const seleccionados = useMemo(() => Array.from(seleccion.values()), [seleccion]);
  const todosVisiblesSeleccionados =
    lotesHabilitados.length > 0 && lotesHabilitados.every((l) => seleccion.has(l.idLote));

  const kpis = useMemo(() => {
    const criticos = lotes.filter((l) => l.alertaVencimiento?.nivel === "critico").length;
    const vigentes = lotes.filter((l) => l.descuentoVigente).length;
    const ahorro = lotes.reduce((acc, l) => acc + l.descuentoUnitario * l.stockDisponible, 0);
    return { criticos, vigentes, ahorro };
  }, [lotes]);

  function alternarSeleccion(lote: LoteDescuentoType) {
    if (lote.alertaVencimiento?.puedeVenderse === false) {
      toast.error("Los lotes vencidos no pueden descontarse; envíalos a merma.");
      return;
    }
    setSeleccion((prev) => {
      const siguiente = new Map(prev);
      if (siguiente.has(lote.idLote)) siguiente.delete(lote.idLote);
      else siguiente.set(lote.idLote, lote);
      return siguiente;
    });
  }

  function alternarTodosVisibles() {
    setSeleccion((prev) => {
      const siguiente = new Map(prev);
      lotesHabilitados.forEach((l) => {
        if (todosVisiblesSeleccionados) siguiente.delete(l.idLote);
        else siguiente.set(l.idLote, l);
      });
      return siguiente;
    });
  }

  const invalidar = () => queryClient.invalidateQueries({ queryKey: ["DescuentoLotes"] });

  const cambiarEstadoMutation = useMutation({
    mutationFn: ({ ids, activo }: { ids: number[]; activo: boolean }) =>
      DesactivarDescuentosApi(ids, activo),
    onSuccess: (respuesta) => {
      toast.success(respuesta.message);
      setSeleccion(new Map());
      invalidar();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const eliminarMutation = useMutation({
    mutationFn: (ids: number[]) => EliminarDescuentosApi(ids),
    onSuccess: (respuesta) => {
      toast.success(respuesta.message);
      setSeleccion(new Map());
      setConfirmarEliminar([]);
      invalidar();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function abrirModal(lote?: LoteDescuentoType) {
    if (lote) setSeleccion(new Map([[lote.idLote, lote]]));
    if (seleccion.size === 0 && !lote) {
      toast.info("Selecciona al menos un lote con las casillas de verificación.");
      return;
    }
    setModalAbierto(true);
  }

  return (
    <div className="min-h-screen p-4 lg:p-6">
      {/* Encabezado */}
      <header
        className="relative mb-5 flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl px-5 py-4 text-white shadow-md"
        style={{ background: GRADIENT }}
      >
        <div className="relative z-10 flex items-center gap-3">
          <span className="rounded-xl bg-white/15 p-2.5">
            <BadgePercent className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold">Gestión de Descuentos</h1>
            <p className="text-xs text-white/80">
              Lotes próximos a vencer primero · campañas aplicadas automáticamente en ventas
            </p>
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-2 text-xs font-semibold">
          <CalendarClock className="h-4 w-4" />
          Orden FEFO: vencimiento ascendente
        </div>
        <div className="pointer-events-none absolute -right-8 -top-12 h-40 w-40 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-16 right-24 h-36 w-36 rounded-full bg-white/5" />
      </header>

      {/* KPIs de la página actual */}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Kpi icon={<Package className="h-5 w-5" />} etiqueta="Lotes en esta página" valor={String(lotes.length)} color={C.dark} />
        <Kpi icon={<AlertTriangle className="h-5 w-5" />} etiqueta="Vencen en ≤ 30 días" valor={String(kpis.criticos)} color="#DC2626" />
        <Kpi icon={<Tag className="h-5 w-5" />} etiqueta="Descuentos vigentes" valor={String(kpis.vigentes)} color="#059669" />
      </div>

      {/* Filtros */}
      <section className="mb-4 rounded-2xl border bg-white p-4 shadow-sm" style={{ borderColor: C.border }}>
        <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_200px_200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }}
              placeholder="Buscar por producto, código de barras, número o código de lote"
              className={`${inputBase} pl-9`}
              style={{ borderColor: C.border, color: C.text }}
            />
          </div>
          <select
            value={nivelAlerta}
            onChange={(e) => { setNivelAlerta(e.target.value as NivelAlertaVencimiento | "todos"); setPagina(1); }}
            className={inputBase}
            style={{ borderColor: C.border, color: C.text }}
            aria-label="Filtrar por alerta de vencimiento"
          >
            <option value="todos">Cualquier alerta</option>
            <option value="vencido">Vencido (bloqueado)</option>
            <option value="critico">Crítico (0–30 días)</option>
            <option value="alerta_descuento">Alerta de descuento (31–90d)</option>
            <option value="preventivo">Preventivo (91–120d)</option>
            <option value="normal">Normal (&gt; 120 días)</option>
          </select>
          <select
            value={estadoDescuento}
            onChange={(e) => { setEstadoDescuento(e.target.value as EstadoDescuentoFiltro); setPagina(1); }}
            className={inputBase}
            style={{ borderColor: C.border, color: C.text }}
            aria-label="Filtrar por estado de descuento"
          >
            <option value="todos">Todo estado de descuento</option>
            <option value="con">Con descuento guardado</option>
            <option value="sin">Sin descuento</option>
            <option value="vigente">Descuento vigente ahora</option>
            <option value="inactivo">Descuento no vigente</option>
          </select>
        </div>
        <p className="mt-2 text-xs text-gray-400">
          Clasificación calculada por el servidor. Los lotes vencidos están bloqueados para
          descuentos y los críticos requieren confirmación explícita al guardar.
        </p>
        {isFetching && !isLoading && (
          <p className="mt-2 text-xs text-purple-500">Actualizando resultados…</p>
        )}
      </section>

      {/* Barra de selección */}
      {(seleccion.size > 0 || lotes.length > 0) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 px-4 py-2.5"
          style={{ borderColor: C.border, background: seleccion.size > 0 ? C.light : "#fff" }}>
          <div className="flex items-center gap-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2 font-semibold" style={{ color: C.text }}>
              <input
                type="checkbox"
                checked={todosVisiblesSeleccionados}
                onChange={alternarTodosVisibles}
                disabled={lotesHabilitados.length === 0}
                className="h-4 w-4 accent-purple-700"
              />
              Seleccionar toda la página
            </label>
            {seleccion.size > 0 && (
              <span className="rounded-full bg-purple-700 px-2.5 py-0.5 text-xs font-bold text-white">
                {seleccion.size} seleccionado{seleccion.size === 1 ? "" : "s"}
              </span>
            )}
          </div>
          {seleccion.size > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => abrirModal()}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white transition-all hover:scale-[1.03]"
                style={{ background: GRADIENT }}
              >
                <BadgePercent className="h-3.5 w-3.5" /> Asignar / editar
              </button>
              <button
                type="button"
                onClick={() => cambiarEstadoMutation.mutate({ ids: [...seleccion.keys()], activo: true })}
                disabled={cambiarEstadoMutation.isPending}
                className="flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-bold transition-colors hover:bg-emerald-50 disabled:opacity-40"
                style={{ borderColor: "#A7F3D0", color: "#047857" }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Activar
              </button>
              <button
                type="button"
                onClick={() => cambiarEstadoMutation.mutate({ ids: [...seleccion.keys()], activo: false })}
                disabled={cambiarEstadoMutation.isPending}
                className="flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-bold transition-colors hover:bg-amber-50 disabled:opacity-40"
                style={{ borderColor: "#FCD34D", color: "#B45309" }}
              >
                <Power className="h-3.5 w-3.5" /> Desactivar
              </button>
              <button
                type="button"
                onClick={() => setConfirmarEliminar([...seleccion.keys()])}
                disabled={eliminarMutation.isPending}
                className="flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-bold transition-colors hover:bg-red-50 disabled:opacity-40"
                style={{ borderColor: "#FECACA", color: "#B91C1C" }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Eliminar
              </button>
              <button
                type="button"
                onClick={() => setSeleccion(new Map())}
                className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                aria-label="Limpiar selección"
                title="Limpiar selección"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tabla */}
      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm" style={{ borderColor: C.border }}>
        <div className="max-h-[calc(100vh-390px)] min-h-[280px] overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 text-[11px] font-bold uppercase tracking-wider text-white"
              style={{ background: GRADIENT }}>
              <tr>
                <th className="w-10 px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={todosVisiblesSeleccionados}
                    onChange={alternarTodosVisibles}
                    disabled={lotesHabilitados.length === 0}
                    className="h-4 w-4 accent-white"
                    aria-label="Seleccionar toda la página"
                  />
                </th>
                <th className="px-4 py-3">Lote</th>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Vencimiento</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Precio → Final</th>
                <th className="px-4 py-3">Descuento</th>
                <th className="px-4 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr><td colSpan={8} className="py-14 text-center text-gray-400">Cargando lotes…</td></tr>
              ) : lotes.length === 0 ? (
                <tr><td colSpan={8} className="py-14 text-center text-gray-400">No hay lotes que coincidan con los filtros.</td></tr>
              ) : (
                lotes.map((lote) => {
                  const bloqueado = lote.alertaVencimiento?.puedeVenderse === false;
                  const porcentajeAhorro = lote.precioOriginal > 0
                    ? Math.round((lote.descuentoUnitario / lote.precioOriginal) * 100)
                    : 0;
                  return (
                    <tr
                      key={lote.idLote}
                      className={`transition-colors hover:bg-purple-50/60 ${seleccion.has(lote.idLote) ? "bg-purple-50/80" : ""}`}
                    >
                      <td className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={seleccion.has(lote.idLote)}
                          onChange={() => alternarSeleccion(lote)}
                          disabled={bloqueado}
                          className="h-4 w-4 accent-purple-700 disabled:cursor-not-allowed"
                          aria-label={`Seleccionar lote ${lote.numeroLote}`}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold" style={{ color: C.text }}>{lote.numeroLote}</p>
                        <p className="text-xs text-gray-400">{lote.codigo}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[210px] truncate font-medium" style={{ color: C.text }}>{lote.nombreComercial}</p>
                        <p className="text-xs text-gray-400">{lote.codigoBarra}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-gray-600">
                            {new Date(`${lote.fechaVencimiento}T00:00:00`).toLocaleDateString("es-BO")}
                          </span>
                          <BadgeVencimiento
                            alerta={lote.alertaVencimiento}
                            diasRestantes={lote.diasRestantes ?? lote.diasParaVencer}
                            compacto
                          />
                          {bloqueado && (
                            <span className="text-[10px] font-bold text-red-600">Bloqueado</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="font-bold" style={{ color: C.text }}>{lote.stockDisponible}</p>
                        <p className="text-xs text-gray-400">de {lote.stock}</p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="text-xs text-gray-400 line-through">{Bs(lote.precioOriginal)}</p>
                        <p className="font-bold" style={{ color: lote.descuentoVigente ? "#059669" : C.text }}>
                          {Bs(lote.precioFinal)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {lote.descuentoVigente ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            {lote.tipoDescuento === "porcentaje" ? `${lote.valor}%` : `${Bs(lote.valor ?? 0)}`} · {porcentajeAhorro}%
                          </span>
                        ) : lote.idDescuentoLote ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-600">
                            <Power className="h-3 w-3" /> Guardado inactivo
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">Sin descuento</span>
                        )}
                        {lote.motivo && (
                          <p className="mt-1 max-w-[180px] truncate text-xs text-gray-400" title={lote.motivo}>
                            {lote.motivo}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => abrirModal(lote)}
                            disabled={bloqueado}
                            className="rounded-lg p-2 text-purple-600 transition-colors hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-30"
                            title={bloqueado ? "Lote vencido: no admite descuento" : lote.idDescuentoLote ? "Editar descuento" : "Asignar descuento"}
                            aria-label={`Editar descuento del lote ${lote.numeroLote}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {lote.idDescuentoLote && (
                            <>
                              <button
                                type="button"
                                onClick={() => cambiarEstadoMutation.mutate({ ids: [lote.idLote], activo: !lote.activo })}
                                disabled={bloqueado}
                                className="rounded-lg p-2 text-amber-600 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-30"
                                title={lote.activo ? "Desactivar" : "Activar"}
                                aria-label={`Cambiar estado del descuento del lote ${lote.numeroLote}`}
                              >
                                <Power className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmarEliminar([lote.idLote])}
                                disabled={bloqueado}
                                className="rounded-lg p-2 text-red-500 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-30"
                                title="Eliminar descuento"
                                aria-label={`Eliminar descuento del lote ${lote.numeroLote}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-xs text-gray-500"
          style={{ borderColor: C.light }}>
          <span>
            {total} lote(s) en total · página {pagina} de {totalPaginas}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
              disabled={pagina <= 1}
              className="rounded-lg border-2 p-1.5 transition-colors hover:bg-purple-50 disabled:opacity-30"
              style={{ borderColor: C.border, color: C.dark }}
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              disabled={pagina >= totalPaginas}
              className="rounded-lg border-2 p-1.5 transition-colors hover:bg-purple-50 disabled:opacity-30"
              style={{ borderColor: C.border, color: C.dark }}
              aria-label="Página siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <DescuentoFormModal
        isOpen={modalAbierto}
        lotes={seleccionados}
        onClose={() => setModalAbierto(false)}
        onSaved={invalidar}
      />

      {/* Confirmación de borrado */}
      {confirmarEliminar.length > 0 && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-base font-bold">Eliminar descuento</h3>
            </div>
            <p className="text-sm text-gray-600">
              {confirmarEliminar.length === 1
                ? "¿Deseas eliminar la campaña de este lote? El precio volverá al original."
                : `¿Deseas eliminar las campañas de ${confirmarEliminar.length} lotes? Los precios volverán al original.`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmarEliminar([])}
                className="rounded-xl border-2 px-4 py-2 text-sm font-bold text-gray-600"
                style={{ borderColor: C.border }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={eliminarMutation.isPending}
                onClick={() => eliminarMutation.mutate(confirmarEliminar)}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:opacity-40"
              >
                {eliminarMutation.isPending ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Kpi({
  icon,
  etiqueta,
  valor,
  color,
}: {
  icon: ReactNode;
  etiqueta: string;
  valor: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-white p-4 shadow-sm" style={{ borderColor: C.border }}>
      <span className="rounded-xl p-2.5" style={{ background: `${color}14`, color }}>{icon}</span>
      <div>
        <p className="text-xs text-gray-500">{etiqueta}</p>
        <p className="text-xl font-bold" style={{ color }}>{valor}</p>
      </div>
    </div>
  );
}
