import { useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  BadgePercent,
  CalendarClock,
  Check,
  Save,
  X,
} from "lucide-react";

import { ApplyDescuentosApi } from "../../Api/DescuentoApi";
import BadgeVencimiento from "../Alertas/BadgeVencimiento";
import type { DescuentoLoteInputType, LoteDescuentoType, TipoDescuento } from "../../types";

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
const round2 = (valor: number) => Math.round((valor + Number.EPSILON) * 100) / 100;

interface DescuentoFormModalProps {
  isOpen: boolean;
  lotes: LoteDescuentoType[];
  onClose: () => void;
  onSaved: () => void;
}

/**
 * Modal de creación / edición masiva. Recibe uno o varios lotes y aplica la
 * MISMA configuración a todos; la vista previa se recalcula en tiempo real.
 */
export default function DescuentoFormModal({
  isOpen,
  lotes,
  onClose,
  onSaved,
}: DescuentoFormModalProps) {
  const [tipoDescuento, setTipoDescuento] = useState<TipoDescuento>("porcentaje");
  const [valor, setValor] = useState("10");
  const [activo, setActivo] = useState(true);
  const [motivo, setMotivo] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [confirmarCritico, setConfirmarCritico] = useState(false);

  // Si todos los lotes seleccionados comparten campaña, precargamos esaconfiguración.
  useEffect(() => {
    if (!isOpen || lotes.length === 0) return;
    const primero = lotes[0];
    const mismoTipo = lotes.every((l) => l.tipoDescuento === primero.tipoDescuento);
    const mismoValor = lotes.every((l) => l.valor === primero.valor);
    setTipoDescuento(mismoTipo && primero.tipoDescuento ? primero.tipoDescuento : "porcentaje");
    setValor(mismoValor && primero.valor != null ? String(primero.valor) : "10");
    setActivo(lotes.every((l) => l.activo));
    setMotivo(lotes.every((l) => l.motivo === primero.motivo) ? (primero.motivo ?? "") : "");
    setFechaInicio(lotes.every((l) => l.fechaInicio === primero.fechaInicio) ? (primero.fechaInicio ?? "").slice(0, 16) : "");
    setFechaFin(lotes.every((l) => l.fechaFin === primero.fechaFin) ? (primero.fechaFin ?? "").slice(0, 16) : "");
    setConfirmarCritico(false);
  }, [isOpen, lotes]);

  const valorNumero = Number(valor);
  const precioMinimo = useMemo(
    () => (lotes.length ? Math.min(...lotes.map((l) => l.precioOriginal)) : 0),
    [lotes]
  );

  // El backend vuelve a clasificar cada lote antes de guardar. Estos flags solo
  // anticipan la UI; no reimplementan los umbrales.
  const lotesCriticos = useMemo(
    () => lotes.filter((l) => l.alertaVencimiento?.nivel === "critico"),
    [lotes]
  );
  const lotesBloqueados = useMemo(
    () => lotes.filter((l) => l.alertaVencimiento?.puedeVenderse === false),
    [lotes]
  );

  const errores = useMemo(() => {
    const lista: string[] = [];
    if (!Number.isFinite(valorNumero) || valorNumero < 0) lista.push("El valor debe ser mayor o igual a 0.");
    if (tipoDescuento === "porcentaje" && valorNumero > 100) lista.push("El porcentaje no puede superar 100%.");
    if (tipoDescuento === "monto" && valorNumero > precioMinimo) {
      lista.push(`El monto no puede superar el precio más bajo de la selección (${Bs(precioMinimo)}).`);
    }
    if (fechaInicio && fechaFin && fechaFin < fechaInicio) {
      lista.push("La fecha fin no puede ser anterior a la fecha de inicio.");
    }
    if (motivo.length > 150) lista.push("El motivo no puede superar 150 caracteres.");
    if (lotesBloqueados.length > 0) {
      lista.push(
        `${lotesBloqueados.length} lote(s) vencido(s) no pueden descontarse. Retíralos de la selección o envíalos a merma.`
      );
    }
    if (lotesCriticos.length > 0 && !confirmarCritico) {
      lista.push(
        `Hay ${lotesCriticos.length} lote(s) en nivel crítico (0–30 días). Confirma explícitamente antes de descontar.`
      );
    }
    return lista;
  }, [
    valorNumero,
    tipoDescuento,
    precioMinimo,
    fechaInicio,
    fechaFin,
    motivo.length,
    lotesBloqueados.length,
    lotesCriticos.length,
    confirmarCritico,
  ]);

  const calcularUnitario = (precio: number) => {
    const calculado = tipoDescuento === "porcentaje" ? (precio * valorNumero) / 100 : valorNumero;
    return round2(Math.min(precio, Math.max(0, Number.isFinite(calculado) ? calculado : 0)));
  };

  const mutacion = useMutation({
    mutationFn: () => {
      const descuentos: DescuentoLoteInputType[] = lotes.map((lote) => ({
        idLote: lote.idLote,
        tipoDescuento,
        valor: valorNumero,
        activo,
        motivo: motivo.trim() || null,
        fechaInicio: fechaInicio || null,
        fechaFin: fechaFin || null,
        // El backend lo exige para lotes de 0-30 días y lo ignora en el resto.
        confirmarCritico: lotesCriticos.length > 0 ? confirmarCritico : undefined,
      }));
      return ApplyDescuentosApi(descuentos);
    },
    onSuccess: (respuesta) => {
      toast.success(respuesta.message);
      onSaved();
      onClose();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Cabecera */}
        <header
          className="sticky top-0 z-10 flex items-center justify-between gap-3 px-6 py-4 text-white"
          style={{ background: GRADIENT }}
        >
          <div className="flex items-center gap-3">
            <BadgePercent className="h-6 w-6" />
            <div>
              <h2 className="text-lg font-bold">
                {lotes.length === 1 ? "Asignar descuento" : `Asignar descuento a ${lotes.length} lotes`}
              </h2>
              <p className="text-xs text-white/80">
                Se aplicará la misma configuración a todos los lotes seleccionados
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 transition-colors hover:bg-white/15"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="grid gap-5 p-6 md:grid-cols-2">
          {/* ── Formulario ───────────────────────────────────────────────── */}
          <section className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                Tipo de descuento
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["porcentaje", "monto"] as const).map((tipo) => (
                  <button
                    key={tipo}
                    type="button"
                    onClick={() => {
                      setTipoDescuento(tipo);
                      setValor(tipo === "porcentaje" ? "10" : String(round2(precioMinimo / 10)));
                    }}
                    className="rounded-xl border-2 px-3 py-2 text-sm font-bold transition-all"
                    style={{
                      borderColor: tipoDescuento === tipo ? C.dark : C.border,
                      background: tipoDescuento === tipo ? C.light : "#fff",
                      color: tipoDescuento === tipo ? C.dark : "#6B7280",
                    }}
                  >
                    {tipo === "porcentaje" ? "% Porcentaje" : "Bs Monto fijo"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="valor" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                Valor {tipoDescuento === "porcentaje" ? "(%)" : "(Bs por unidad)"}
              </label>
              <input
                id="valor"
                type="number"
                min={0}
                max={tipoDescuento === "porcentaje" ? 100 : precioMinimo}
                step="0.01"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                className={inputBase}
                style={{ borderColor: C.border, color: C.text }}
              />
              <p className="mt-1 text-xs text-gray-400">
                {tipoDescuento === "porcentaje"
                  ? "0 a 100 % sobre el precio del producto"
                  : `Máximo ${Bs(precioMinimo)} (precio más bajo de la selección)`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fechaInicio" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                  Desde <span className="font-normal normal-case">(opcional)</span>
                </label>
                <input
                  id="fechaInicio"
                  type="datetime-local"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className={inputBase}
                  style={{ borderColor: C.border, color: C.text }}
                />
              </div>
              <div>
                <label htmlFor="fechaFin" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                  Hasta <span className="font-normal normal-case">(opcional)</span>
                </label>
                <input
                  id="fechaFin"
                  type="datetime-local"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                  className={inputBase}
                  style={{ borderColor: C.border, color: C.text }}
                />
              </div>
            </div>

            <div>
              <label htmlFor="motivo" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                Motivo <span className="font-normal normal-case">(opcional, máx. 150)</span>
              </label>
              <input
                id="motivo"
                type="text"
                maxLength={150}
                placeholder="Ej. Promoción por vencimiento próximo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className={inputBase}
                style={{ borderColor: C.border, color: C.text }}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3 py-2.5"
              style={{ borderColor: C.border, background: activo ? C.light : "#F9FAFB" }}>
              <input
                type="checkbox"
                checked={activo}
                onChange={(e) => setActivo(e.target.checked)}
                className="h-4 w-4 accent-purple-700"
              />
              <span className="text-sm font-semibold" style={{ color: C.text }}>
                Campaña activa
              </span>
              <span className="ml-auto text-xs text-gray-500">
                {activo ? "Aplica en ventas" : "Guardada pero inactiva"}
              </span>
            </label>

            {lotesCriticos.length > 0 && (
              <label
                className="flex cursor-pointer items-start gap-2.5 rounded-xl border-2 border-orange-200 bg-orange-50 px-3 py-2.5"
              >
                <input
                  type="checkbox"
                  checked={confirmarCritico}
                  onChange={(e) => setConfirmarCritico(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-orange-600"
                />
                <span className="text-xs leading-relaxed text-orange-900">
                  <strong>Confirmación crítica.</strong> {lotesCriticos.length} lote(s) vencen en 0–30
                  días. Confirmo explícitamente que deseo aplicarles el descuento.
                </span>
              </label>
            )}

            {lotesBloqueados.length > 0 && (
              <div className="rounded-xl border-2 border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                {lotesBloqueados.length} lote(s) vencido(s) bloqueados para descuento.
              </div>
            )}

            {errores.length > 0 && (
              <div className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {errores.map((error) => (
                  <p key={error} className="flex items-start gap-1.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                    {error}
                  </p>
                ))}
              </div>
            )}
          </section>

          {/* ── Vista previa ─────────────────────────────────────────────── */}
          <section className="rounded-2xl border p-4" style={{ borderColor: C.border, background: "#FBF8FE" }}>
            <div className="mb-3 flex items-center gap-2">
              <CalendarClock className="h-4 w-4" style={{ color: C.medium }} />
              <h3 className="text-sm font-bold" style={{ color: C.text }}>Vista previa en tiempo real</h3>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-xl border border-white bg-white">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-purple-50 text-[10px] font-bold uppercase tracking-wide text-purple-900">
                  <tr>
                    <th className="px-3 py-2">Lote / Producto</th>
                    <th className="px-2 py-2 text-right">Precio</th>
                    <th className="px-2 py-2 text-right">Dto. u.</th>
                    <th className="px-3 py-2 text-right">Final</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {lotes.slice(0, 8).map((lote) => {
                    const unitario = calcularUnitario(lote.precioOriginal);
                    const final = round2(lote.precioOriginal - unitario);
                    return (
                      <tr key={lote.idLote} className="hover:bg-gray-50/80">
                        <td className="px-3 py-2">
                          <p className="font-bold" style={{ color: C.text }}>{lote.numeroLote}</p>
                          <div className="mt-0.5">
                            <BadgeVencimiento alerta={lote.alertaVencimiento} compacto />
                          </div>
                          <p className="max-w-[150px] truncate text-gray-500">{lote.nombreComercial}</p>
                        </td>
                        <td className="px-2 py-2 text-right text-gray-500">{Bs(lote.precioOriginal)}</td>
                        <td className="px-2 py-2 text-right font-semibold text-red-500">-{Bs(unitario)}</td>
                        <td className="px-3 py-2 text-right font-bold" style={{ color: C.dark }}>{Bs(final)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {lotes.length > 8 && (
              <p className="mt-2 text-center text-xs text-gray-500">
                y {lotes.length - 8} lotes más con el mismo descuento
              </p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-gray-500">
              El descuento se guarda por lote y se aplica automáticamente en el POS solo mientras
              la campaña esté activa y dentro del rango de fechas.
            </p>
          </section>
        </div>

        {/* Pie de acciones */}
        <footer className="sticky bottom-0 flex items-center justify-between gap-3 border-t bg-white px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border-2 px-4 py-2 text-sm font-bold text-gray-600 transition-all hover:bg-gray-50"
            style={{ borderColor: C.border }}
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={errores.length > 0 || mutacion.isPending || lotes.length === 0}
            onClick={() => mutacion.mutate()}
            className="flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold text-white shadow-md transition-all hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-40"
            style={{ background: GRADIENT }}
          >
            {mutacion.isPending ? <Check className="h-4 w-4 animate-pulse" /> : <Save className="h-4 w-4" />}
            {mutacion.isPending ? "Guardando..." : "Guardar descuento"}
          </button>
        </footer>
      </div>
    </div>
  );
}
