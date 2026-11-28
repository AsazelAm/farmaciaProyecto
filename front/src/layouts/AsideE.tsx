import { useEffect } from "react";
import { useNavigate, Navigate, Outlet } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { useAuth } from "../Hook/UseAuth";
import Loading from "../Helpers/Loading";
import iconuser from "../assets/group.png";
//import icondoc from "../assets/doc.png";
import 'react-toastify/dist/ReactToastify.css';
import NavItem from "./Admin/NavItem";
import SubMenu from "./Admin/SubMenu";
import CampanaAlertasVencimiento from "../Components/Alertas/CampanaAlertasVencimiento";

export default function Aside() {
  const navigate = useNavigate();
 
  const { user, isError, isLoading } = useAuth();
  const Rol = user?.nameRol;

  
  useEffect(() => {
    if (!isLoading && !isError && user && Rol !== 'EncargadoInventario') {
      navigate("/");
    }
  }, [isLoading, isError, user, Rol, navigate]);

  const handleLogout = () => {
    localStorage.removeItem('AUTH_TOKEN');
    localStorage.removeItem('FTU');
    globalThis.location.href = globalThis.location.origin;
  }

  if (isLoading) return <Loading />;
  if (isError) return <Navigate to="/" />;

  if (Rol !== 'EncargadoInventario') return null;

  return (
    <div className="flex min-h-screen bg-[#DEEAFF] overflow-x-hidden" >
      {/* Contenedor del Aside con posicionamiento fijo/sticky */}
      <aside className="
        sticky top-0 left-0 z-50
        rounded-r-xl
        group w-[90px] hover:w-[260px] 
        h-screen 
        bg-[#42137B] 
        flex flex-col justify-between 
        transition-all duration-500 ease-in-out
        shadow-2xl border-r border-white/10
        overflow-y-auto overflow-x-hidden
      ">
        <nav className="py-8 flex flex-col gap-4">
          {/* Foto, nombre y rol del usuario */}
          <div className="flex items-center gap-3 px-3 mb-6">
             <div className="w-10 h-10 shrink-0 bg-white/10 rounded-full flex items-center justify-center overflow-hidden">
                {user?.img
                   ? <img
                        src={`${import.meta.env.VITE_API_URL.replace('/api', '')}/${user.img.replace(/\\/g, '/')}`}
                        alt={`${user.nombre} ${user.apellido}`}
                        className="w-full h-full object-cover"
                     />
                   : <span className="text-white font-bold">{user?.nombre?.charAt(0).toUpperCase()}</span>
                }
             </div>
             <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 overflow-hidden whitespace-nowrap">
                <p className="text-white text-sm font-semibold leading-tight">{user?.nombre} {user?.apellido}</p>
                <p className="text-white/60 text-xs">{user?.nameRol}</p>
             </div>
          </div>

          <div className="px-2 space-y-1">
           

            <SubMenu icon={iconuser} label="Catálogo">
              <NavItem to="/DashboardEncargadoInventario/Productos" icon={iconuser} label="Productos" />
              <NavItem to="/DashboardEncargadoInventario/Presentacion" icon={iconuser} label="Presentación" />
              <NavItem to="/DashboardEncargadoInventario/TipoProductos" icon={iconuser} label="Tipos" />
              <NavItem to="/DashboardEncargadoInventario/Laboratorios" icon={iconuser} label="Laboratorios" />
            </SubMenu>

            <SubMenu label="Contactos Comerciales" icon={iconuser}>
              <NavItem to="/DashboardEncargadoInventario/Proveedor" icon={iconuser} label="Proveedores" />
           
            </SubMenu>

            <SubMenu label="Compra de Lotes" icon={iconuser}>
              <NavItem to="/DashboardEncargadoInventario/Compra" icon={iconuser} label="Compra" />
              <NavItem to="/DashboardEncargadoInventario/NewCompra" icon={iconuser} label="Nueva Compra" />
              <NavItem to="/DashboardEncargadoInventario/Lote" icon={iconuser} label="Lotes" />
            </SubMenu>

          

            <SubMenu label="Devoluciones" icon={iconuser}>
              <NavItem to="/DashboardEncargadoInventario/Devoluciones" icon={iconuser} label="Devoluciones" />
            </SubMenu>

            <SubMenu label="Bajas y mermas" icon={iconuser}>
              <NavItem to="/DashboardEncargadoInventario/BajasLotesVencidos" icon={iconuser} label="Bajas de lotes vencidos" />
              <NavItem to="/DashboardEncargadoInventario/Descuentos" icon={iconuser} label="Descuentos por lote" />
              <NavItem to="/DashboardEncargadoInventario/AlertasVencimiento" icon={iconuser} label="Alertas de vencimiento" />
            </SubMenu>

            <SubMenu label="Reportes" icon={iconuser}>
              <NavItem to="/DashboardEncargadoInventario/ReportesCompras" icon={iconuser} label="Compras" />
              <NavItem to="/DashboardEncargadoInventario/ReportesVencimientos" icon={iconuser} label="Control Vencimientos" />
              <NavItem to="/DashboardEncargadoInventario/ReportesInventario" icon={iconuser} label="Inventario Valorizado" />
            
              <NavItem to="/DashboardEncargadoInventario/ReportesDevolucionesProveedor" icon={iconuser} label="Devoluciones Proveedores" />
              <NavItem to="/DashboardEncargadoInventario/ReportesRotacionProductos" icon={iconuser} label="Rotación ABC Productos" />
            </SubMenu>

  
          </div>
        </nav>

        {/* Sección de Botón Salir - Mejorada visualmente */}
        <div className="p-4 border-t border-white/10 mb-4">
          <button
            onClick={handleLogout}
            className="
              w-full flex items-center justify-center gap-2
              py-3 px-2
              bg-red-590 hover:bg-red-600 
              text-white border-[1px] hover:text-white
              rounded-xl transition-all duration-300
              group-hover:px-4
            "
          > 
            <span className="font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
               Cerrar Sesión 
            </span>
            
          </button>
        </div>
      </aside>

      {/* Contenedor Principal (Outlet) */}
      <main className="flex-1 min-w-0 h-screen overflow-y-auto bg-[#DEEAFF]">
        <div className="flex justify-end px-6 pt-4">
          <CampanaAlertasVencimiento />
        </div>
        <div className="p-6 pt-3">
           <Outlet />
        </div>
      </main>

      <ToastContainer pauseOnHover={false} pauseOnFocusLoss={false} />
    </div>
  );
}