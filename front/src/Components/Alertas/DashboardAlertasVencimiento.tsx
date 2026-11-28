import { Link, useLocation } from "react-router-dom";
import { BadgePercent, ClipboardList, Package } from "lucide-react";

import PanelAlertasVencimiento from "./PanelAlertasVencimiento";

/** Dashboard de los roles sin panel propio: inventario y ventas. */
export default function DashboardAlertasVencimiento({ rol }: { rol: string }) {
  const { pathname } = useLocation();
  const esVendedor = pathname.startsWith("/DashboardVendedorFarmaceutico");
  const base = esVendedor ? "/DashboardVendedorFarmaceutico" : "/DashboardEncargadoInventario";

  return (
    <div className="min-h-screen p-2">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2D0A47]">Panel de {rol}</h1>
          <p className="text-sm text-gray-500">
            Prioridades de vencimiento calculadas en el servidor con FEFO y stock disponible.
          </p>
        </div>
        <Link
          to={`${base}/AlertasVencimiento`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-[#4A1A6E] to-[#7B3FA0] px-4 py-2 text-xs font-bold text-white shadow"
        >
          <ClipboardList className="h-4 w-4" /> Ver listado completo
        </Link>
      </header>

      <PanelAlertasVencimiento limite={8} ruta={`${base}/AlertasVencimiento`} />

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          to={`${base}/${esVendedor ? "Venta" : "Lote"}`}
          className="flex items-center gap-3 rounded-2xl border border-[#D8B4F0] bg-white p-4 shadow-sm transition-all hover:scale-[1.01]"
        >
          <span className="rounded-xl bg-[#F3EBF9] p-2.5 text-[#7B3FA0]"><Package className="h-5 w-5" /></span>
          <div>
            <p className="text-sm font-bold text-[#2D0A47]">{esVendedor ? "Nueva venta (FEFO)" : "Lotes de inventario"}</p>
            <p className="text-xs text-gray-500">Prioriza siempre el lote que vence primero.</p>
          </div>
        </Link>
        <Link
          to={`${base}/${esVendedor ? "Venta" : "Descuentos"}`}
          className="flex items-center gap-3 rounded-2xl border border-[#D8B4F0] bg-white p-4 shadow-sm transition-all hover:scale-[1.01]"
        >
          <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700"><BadgePercent className="h-5 w-5" /></span>
          <div>
            <p className="text-sm font-bold text-[#2D0A47]">
              {esVendedor ? "Descuentos vigentes en el POS" : "Descuentos por lote"}
            </p>
            <p className="text-xs text-gray-500">La ventana recomendada es de 31 a 90 días.</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
