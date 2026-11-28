import { AlertTriangle, Ban, Check, Clock, Tag } from "lucide-react";
import {
  COLOR_ALERTA_VENCIMIENTO,
  type AlertaVencimientoType,
  type NivelAlertaVencimiento,
} from "../../types";

const ICONOS: Record<NivelAlertaVencimiento, typeof AlertTriangle> = {
  vencido: Ban,
  critico: AlertTriangle,
  alerta_descuento: Tag,
  preventivo: Clock,
  normal: Check,
};

interface BadgeVencimientoProps {
  /** Objeto devuelto por el backend. No se clasifica en el cliente. */
  alerta?: AlertaVencimientoType | null;
  /** Solo para reforzar el texto cuando el endpoint no trae la alerta. */
  diasRestantes?: number | null;
  compacto?: boolean;
  className?: string;
}

/**
 * Badge transversal de vencimiento. Pinta la decisión del servicio central del
 * backend (`VencimientoService`); aquí no se reimplementan umbrales.
 */
export default function BadgeVencimiento({
  alerta,
  diasRestantes,
  compacto = false,
  className = "",
}: BadgeVencimientoProps) {
  if (!alerta) return null;

  const color = COLOR_ALERTA_VENCIMIENTO[alerta.nivel];
  const Icono = ICONOS[alerta.nivel];
  const dias = alerta.diasRestantes ?? diasRestantes;
  const textoDias =
    dias === null || dias === undefined
      ? alerta.etiqueta
      : dias < 0
        ? `${alerta.etiqueta} · ${Math.abs(dias)}d vencido`
        : `${alerta.etiqueta} · ${dias}d`;

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border font-bold ${
        compacto ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
      } ${className}`}
      style={{ backgroundColor: color.bg, color: color.text, borderColor: color.border }}
      title={alerta.advertencia}
    >
      <Icono className={compacto ? "h-2.5 w-2.5" : "h-3 w-3"} />
      {compacto ? alerta.etiqueta : textoDias}
    </span>
  );
}
