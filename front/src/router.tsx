import {HashRouter, Routes, Route} from "react-router-dom"
import Logins from "./view/Login"
import VerificarCodigoVista from "./view/VerificarCodigo"
import Main from "./layouts/Main"
//vistas
import Aside from "./layouts/Aside"
import AsideF from "./layouts/AsideF";
import AsideE from "./layouts/AsideE";
//

//admin
import Dashboard from "./view/Dashboard/Admin/Dashboard"
import AlertasVencimiento from "./view/Dashboard/Admin/AlertasVencimiento"

import User from "./view/Dashboard/Admin/User/User"
import TipoUs from "./view/Dashboard/Admin/User/TipoUs";

import Productos from "./view/Dashboard/Admin/Catalogo/Productos";
import Presentacion from "./view/Dashboard/Admin/Catalogo/Presentacion";
import TipoProductos from "./view/Dashboard/Admin/Catalogo/TipoProducto";
import Laboratorios from "./view/Dashboard/Admin/Catalogo/Laboratorio";

import Proveedor from "./view/Dashboard/Admin/ContactosComerciales/Proveedor";
import Cliente from "./view/Dashboard/Admin/ContactosComerciales/Cliente";

import Compra from "./view/Dashboard/Admin/CompraLote/Compra";
import NewCompra from "./view/Dashboard/Admin/CompraLote/NewCompra";
import Lote from "./view/Dashboard/Admin/CompraLote/Lote";

import Venta from "./view/Dashboard/Admin/Venta/Venta";
import NewVenta from "./view/Dashboard/Admin/Venta/NewVenta";
import Descuentos from "./view/Dashboard/Admin/Descuento/Descuentos";

import Devolucion from "./view/Dashboard/Admin/Devolucion/Devolucion";
import BajasLotesVencidos from "./view/Dashboard/Admin/Bajas/BajasLotesVencidos";

import Reportes from "./view/Dashboard/Admin/Reportes/Reporte";
import ReporteCompra from "./view/Dashboard/Admin/Reportes/ReporteCompra";
import ReporteVencimientos from "./view/Dashboard/Admin/Reportes/ReporteVencimientos";
import ReporteInventario from "./view/Dashboard/Admin/Reportes/ReporteInventario";
import ReporteDevoluciones from "./view/Dashboard/Admin/Reportes/ReporteDevoluciones";
import ReporteDevolucionesProveedor from "./view/Dashboard/Admin/Reportes/ReporteDevolucionesProveedor";
import ReporteRotacionProductos from "./view/Dashboard/Admin/Reportes/ReporteRotacionProductos";
import ReporteFacturacion from "./view/Dashboard/Admin/Reportes/ReporteFacturacion";
//

//VENDEDORFARMACEUTICO
import DashboardVendedorFarmaceutico from "./view/DashboardVendedorFarmaceutico/VendedorFarmaceutico/DashboardVendedorFarmaceutico";


//


//EncargadoInventario
import DashboardEncargadoInventario from "./view/DashboardEncargadoInventario/EncargadoInventario/DashboardEncargadoInventario";

//


export default function Router() {
  return (
    <HashRouter>
        <Routes>
            <Route element={<Main/>}>
              <Route path="/"  element={<Logins/>} index/>
              <Route path="/VerificarCodigo"  element={<VerificarCodigoVista/>}/>
            </Route>
            <Route element={<Aside/>}>
              <Route path="/Dashboard"  element={<Dashboard/>} index/>
              <Route path="/Dashboard/AlertasVencimiento"  element={<AlertasVencimiento/>}/>
              <Route path="/Dashboard/Usuarios"  element={<User/>}/>
              <Route path="/Dashboard/TipoUs" element={<TipoUs/>}/>
              <Route path="/Dashboard/Productos" element={<Productos/>}/>
              <Route path="/Dashboard/Presentacion" element={<Presentacion/>}/>
              <Route path="/Dashboard/TipoProductos" element={<TipoProductos/>}/>
              <Route path="/Dashboard/Laboratorios" element={<Laboratorios/>}/>
              <Route path="/Dashboard/Proveedor" element={<Proveedor/>}/>
              <Route path="/Dashboard/Cliente" element={<Cliente/>}/>
              <Route path="/Dashboard/Compra" element={<Compra/>}/>
              <Route path="/Dashboard/NewCompra" element={<NewCompra/>}/>
              <Route path="/Dashboard/Lote" element={<Lote/>}/>
              <Route path="/Dashboard/Venta" element={<Venta/>}/>
              <Route path="/Dashboard/NewVenta" element={<NewVenta/>}/>
              <Route path="/Dashboard/Descuentos" element={<Descuentos/>}/>
              <Route path="/Dashboard/Devoluciones" element={<Devolucion/>}/>
              <Route path="/Dashboard/BajasLotesVencidos" element={<BajasLotesVencidos/>}/>
              <Route path="/Dashboard/Reportes" element={<Reportes/>}/>
              <Route path="/Dashboard/ReportesCompras" element={<ReporteCompra/>}/>
              <Route path="/Dashboard/ReportesVencimientos" element={<ReporteVencimientos/>}/>
              <Route path="/Dashboard/ReportesInventario" element={<ReporteInventario/>}/>
              <Route path="/Dashboard/ReportesDevoluciones" element={<ReporteDevoluciones/>}/>
              <Route path="/Dashboard/ReportesDevolucionesProveedor" element={<ReporteDevolucionesProveedor/>}/>
              <Route path="/Dashboard/ReportesRotacionProductos" element={<ReporteRotacionProductos/>}/>
              <Route path="/Dashboard/ReportesFacturacion" element={<ReporteFacturacion/>}/>
            </Route>



            
            {/* VENDEDOR FARMACEUTICO */}
              <Route path="/DashboardVendedorFarmaceutico" element={<AsideF />}>
                <Route index element={<DashboardVendedorFarmaceutico />} />
                <Route path="AlertasVencimiento" element={<AlertasVencimiento />} />
                <Route path="Lote" element={<Lote />} />
                <Route path="Venta" element={<Venta />} />
                <Route path="NewVenta" element={<NewVenta />} />
                <Route path="Cliente" element={<Cliente />} />
                <Route path="Devoluciones" element={<Devolucion />} />
                <Route path="Reportes" element={<Reportes />} />
                <Route path="ReportesRotacionProductos" element={<ReporteRotacionProductos />} />
                <Route path="ReportesFacturacion" element={<ReporteFacturacion />} />
                <Route path="ReportesInventario" element={<ReporteInventario/>}/>
              </Route>

              {/* ENCARGADO INVENTARIO */}
              <Route path="/DashboardEncargadoInventario" element={<AsideE />}>
                <Route index element={<DashboardEncargadoInventario />} />
                <Route path="AlertasVencimiento" element={<AlertasVencimiento />} />
                <Route path="Productos" element={<Productos/>}/>
              <Route path="Presentacion" element={<Presentacion/>}/>
              <Route path="TipoProductos" element={<TipoProductos/>}/>
              <Route path="Laboratorios" element={<Laboratorios/>}/>
              <Route path="Proveedor" element={<Proveedor/>}/>
              <Route path="Compra" element={<Compra/>}/>
              <Route path="NewCompra" element={<NewCompra/>}/>
              <Route path="Lote" element={<Lote/>}/>
               <Route path="Devoluciones" element={<Devolucion />} />
               <Route path="BajasLotesVencidos" element={<BajasLotesVencidos/>}/>
               <Route path="Descuentos" element={<Descuentos/>}/>
                <Route path="ReportesCompras" element={<ReporteCompra/>}/>
              <Route path="ReportesVencimientos" element={<ReporteVencimientos/>}/>
              <Route path="ReportesInventario" element={<ReporteInventario/>}/>
              <Route path="ReportesDevolucionesProveedor" element={<ReporteDevolucionesProveedor/>}/>
              <Route path="ReportesRotacionProductos" element={<ReporteRotacionProductos/>}/>
              </Route>


        </Routes>
    </HashRouter>
  )
}
