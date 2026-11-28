# Alertas de vencimiento (backend)

Fuente única de verdad: `backend/src/Services/VencimientoService.ts`.
No hay columnas nuevas: los días se calculan con `DATEDIFF(fechaVencimiento, CURDATE())` y la clasificación se reutiliza en todos los modelos mediante `conAlertaVencimiento`, `sqlDiasRestantes` y `sqlNivelVencimiento`.

## Niveles

| `alertaVencimiento.nivel` | `diasRestantes` | Venta | Descuento |
|---|---|---|---|
| `vencido` | `< 0` | bloqueada | bloqueado, enviar a merma |
| `critico` | `0..30` | permitida, máxima prioridad | requiere `confirmarCritico: true` |
| `alerta_descuento` | `31..90` | permitida | ventana recomendada |
| `preventivo` | `91..120` | permitida | seguimiento temprano |
| `normal` | `> 120` | permitida | sin alerta |

Objeto devuelto en cada lote:

```json
{
  "nivel": "critico",
  "diasRestantes": 12,
  "etiqueta": "Crítico",
  "puedeVenderse": true,
  "elegibleParaDescuento": true,
  "advertencia": "Vence en 12 día(s): máxima prioridad de salida; requiere confirmación explícita para descontar."
}
```

## Endpoints (JWT requerido)

- `GET /api/alertas-vencimiento/resumen?limite=10` → `porNivel`, `totalLotes`, `vencidos`, `criticos`, `criticosYVencidos`, `topUrgentes`.
- `GET /api/alertas-vencimiento?nivel=critico&busqueda=abc&pagina=1&porPagina=50` → `{ data, total }`.

Alias PascalCase: `/api/AlertasVencimiento`.

## Integración

- Lotes: `/api/Lote/GetLote`, `/api/Lote/GetLote/:idLote` (filtro `nivelAlerta`).
- Descuentos: `/api/DescuentoLote/GetLotes` (filtros `nivelAlerta` y el histórico `nivelVencimiento`). En `Apply`, los lotes críticos exigen `confirmarCritico: true` por elemento.
- Ventas: `GetLotesDisponibles`, `GetAlertaFEFO` y detalle de venta incluyen la alerta. `AddVenta`/`UpdateVenta` rechazan `diasRestantes < 0` aunque `lote.estado = 'activo'`, y la transacción vuelve a verificarlo antes de descontar stock.
- Inventario: `/api/Reporte/GetDatosInventario?nivelAlerta=...`.
- Catálogo/POS: `/api/Producto/GetProducto` devuelve la alerta del lote con vencimiento más próximo y stock > 0.
- Bajas y dashboard: `GetLotesVencidos`, `GetProximosAVencer`, `GetLotesPorVencer` incluyen el objeto de alerta.
