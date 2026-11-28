# AGENTS.md

## Comandos y verificación
- No hay `package.json` raíz ni workspace: `backend/` y `front/` son proyectos npm independientes. Ejecuta todo desde cada carpeta. No hay tests, CI ni hooks; verificar = typecheck + build.
- `npx.ps1` falla por ExecutionPolicy en este equipo: usa `node node_modules/typescript/bin/tsc ...` o `node node_modules/vite/bin/vite.js build`.
- Backend: `npm run dev` (nodemon + ts-node, `PORT` o 8080). `npm run build` emite a `backend/dist`, **versionado en git**: compila antes de `npm start` (ejecuta `dist/index.js`). Solo tipos: `node node_modules/typescript/bin/tsc --noEmit --pretty false`.
- Front: `npm run build` = `tsc -b && vite build`; `tsc -b` usa project references con `strict`, `noUnusedLocals` y `noUnusedParameters`. `npm run lint` no corre durante el build; `front/dist` no está versionado.
- `front/tsconfig.app.json` excluye `src/view/RegisterDocente.tsx`, `src/Components/DocenteRegistrar` y `src/Helpers/Contenido.tsx`: `tsc -b` **no** los revisa.

## Configuración
- Los `.env` de ambos paquetes están versionados. Backend (`dotenv.config()` en `config/db.ts`): `URL_BD`, `USER_BD`, `USER_PASSWORD`, `DATABASE`, `PORT_BD`, `PORT`, `JWT_SECRET`. El código hace fallback `PORT_BD=3307`, pero el `.env` actual usa `3306`; los docs SQL dicen 3307 — confía en `.env`.
- Front: `VITE_API_URL` **debe terminar en `/api`** (el código hace `.replace('/api', '')` para armar URLs de imágenes). No hay proxy de Vite: levanta backend y front por separado.
- El JWT del front se guarda en `localStorage.AUTH_TOKEN` y lo inyecta el interceptor de `front/src/lib/Axios.ts`.

## Arquitectura que no se ve en los nombres
- Backend: `Routes → controllers → Models`, SQL crudo parametrizado (`?`) y un único pool en `config/db.ts`. Todo router nuevo se monta en `src/server.ts` bajo `/api/<Nombre>`.
- `authenticate` (`Middleware/auth.ts`) verifica el JWT `{id}` y recarga el usuario desde BD. `requireRoles` está en `Middleware/roles.ts`, **no** en `auth.ts`, y va después de `authenticate`. Roles exactos: `Admin`, `EncargadoInventario`, `VendedorFarmaceutico`.
- Errores: helpers de `src/Utils/errors.ts` (`AppError`, `badRequest`, `forbidden`, `notFound`, `conflict`). `handleInputErrors` responde `{status, field, message}`; varios controllers históricos responden `{error}`.
- Front: `HashRouter`. El rol se decide por prefijo de ruta (`/Dashboard`, `/DashboardVendedorFarmaceutico`, `/DashboardEncargadoInventario`) con los layouts `Aside`, `AsideF` y `AsideE`. Una vista nueva va en `router.tsx` **y** en el menú del layout correspondiente; la campana de alertas también deriva su destino del prefijo de `pathname`.
- Schemas Zod centralizados en `front/src/types/index.ts`, servicios Axios en `front/src/Api/`. Los `DECIMAL` de MariaDB llegan como string: `z.union([z.number(), z.string()]).transform(Number)`.
- No reimplementes umbrales ni badges en el front: los schemas canónicos ya están en `types/index.ts` y el badge común es `Components/Alertas/BadgeVencimiento.tsx`.

## Base de datos y reglas de negocio
- Fuente de esquema actual: `DBFARMACIA28-11-26.sql` (dump con datos). No hay runner de migraciones: `backend/sql/*.sql` se aplican a mano. Ese dump **no trae** `descuentolote` ni `mermalote`: aplicar `002_descuentolote.sql` y `001_mermalote.sql` si faltan.
- `descuentolote` tiene `UNIQUE (idLote)`: alta/edición usan `INSERT ... ON DUPLICATE KEY UPDATE`. Una campaña vigente gana sobre el descuento manual del POS.
- FEFO repetido en varios modelos: lote vendible = `estado='activo'`, `stock > 0` (restando reservas de `mermalote` en `pendiente`/`aprobada`) y `fechaVencimiento > CURDATE()`. Un cambio ahí debe replicarse en todos los modelos que lo consultan.
- `detalleventa.descuento` es el descuento **total de la línea**, no unitario. La venta recalcula subtotal, descuento y total en el servidor dentro de la transacción; no confiar en los totales enviados por el cliente.
- Alertas de vencimiento: `backend/src/Services/VencimientoService.ts` es la **única fuente de verdad**; no agregues columnas. Umbrales `<0 / 0-30 / 31-90 / 91-120 / >120`; reutiliza `conAlertaVencimiento`, `sqlDiasRestantes` y `sqlNivelVencimiento`. El filtro canónico es `nivelAlerta`; `nivelVencimiento` (`critico|proximo|normal`) es el histórico y aún aparece en descuentos/reportes.
- Endpoints `GET /api/alertas-vencimiento[/resumen]` (alias `/api/AlertasVencimiento`). `descuentolote` exige `confirmarCritico: true` para lotes de 0–30 días y bloquea vencidos; ventas rechazan `diasRestantes < 0` aunque `lote.estado = 'activo'`.
- `backend/sql/DESCUENTOLOTE.md` conserva texto histórico ("clasificación en frontend", niveles viejos): manda `VencimientoService.ts`.

## Imágenes
- Las subidas se guardan en `backend/Uploads/img/<Entidad>/<id>-<fecha>/` y la BD guarda la ruta relativa `Uploads/img/...`. `deletePreviousImage` en `Middleware/SaveImg.ts` borra el archivo anterior tras actualizar la ruta; los modelos `UpdateRutaimg`/`UpdateImgProductoM` devuelven la ruta previa. No borra defaults (`Uploads/sinIMG`) ni rutas fuera de `Uploads/img`.
- `server.ts` sirve `/Uploads` desde `backend/Uploads` (mayúsculas, igual que la carpeta versionada).
