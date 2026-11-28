# Descuentos por lote — SQL clave, endpoints y flujo en ventas

## 1. Migración

```bash
mysql -u <user> -p -P 3307 dbfarmacia < backend/sql/002_descuentolote.sql
```

`descuentolote` tiene **UNIQUE en `idLote`**: un lote tiene como máximo una campaña.
Por eso el alta y la edición usan el mismo `INSERT ... ON DUPLICATE KEY UPDATE`.

---

## 2. Consultas SQL clave

### 2.1 Lotes vendibles en orden FEFO, con su descuento (pantalla de gestión)

```sql
SELECT l.idLote, l.codigo, l.numeroLote, l.stock, l.fechaVencimiento,
       DATEDIFF(l.fechaVencimiento, CURDATE()) AS diasParaVencer,
       p.nombreComercial, p.codigoBarra, p.precio AS precioOriginal,
       dl.tipoDescuento, dl.valor, dl.activo, dl.motivo,
       dl.fechaInicio, dl.fechaFin,
       CASE WHEN dl.activo = 1
                 AND (dl.fechaInicio IS NULL OR dl.fechaInicio <= NOW())
                 AND (dl.fechaFin IS NULL OR dl.fechaFin >= NOW())
            THEN 1 ELSE 0 END AS descuentoVigente,
       CASE WHEN dl.activo = 1
                 AND (dl.fechaInicio IS NULL OR dl.fechaInicio <= NOW())
                 AND (dl.fechaFin IS NULL OR dl.fechaFin >= NOW())
            THEN CASE dl.tipoDescuento
                   WHEN 'porcentaje' THEN ROUND(p.precio * dl.valor / 100, 2)
                   ELSE LEAST(dl.valor, p.precio)
                 END
            ELSE 0 END AS descuentoUnitario
FROM lote l
INNER JOIN producto p ON p.idProducto = l.idProducto
LEFT JOIN descuentolote dl ON dl.idLote = l.idLote
WHERE l.estado = 'activo'
  AND l.stock > 0
  AND l.fechaVencimiento > CURDATE()
  AND p.estado = 1
ORDER BY l.fechaVencimiento ASC, l.idLote ASC;
```

Los días restantes se clasifican en el frontend: **crítico ≤ 30**, **próximo 31–90**, **normal > 90**.

### 2.2 Descuento vigente de un lote (se ejecuta DENTRO de la transacción de venta)

```sql
SELECT dl.idDescuentoLote, dl.idLote, dl.tipoDescuento, dl.valor, p.precio AS precioUnitario,
       CASE dl.tipoDescuento
         WHEN 'porcentaje' THEN ROUND(p.precio * dl.valor / 100, 2)
         ELSE LEAST(dl.valor, p.precio)
       END AS descuentoUnitario
FROM descuentolote dl
INNER JOIN lote l ON l.idLote = dl.idLote
INNER JOIN producto p ON p.idProducto = l.idProducto
WHERE dl.idLote = ?
  AND dl.activo = 1
  AND (dl.fechaInicio IS NULL OR dl.fechaInicio <= NOW())
  AND (dl.fechaFin IS NULL OR dl.fechaFin >= NOW())
  AND l.estado = 'activo' AND l.stock > 0
  AND l.fechaVencimiento > CURDATE()
  AND p.estado = 1;
```

### 2.3 Alta / edición (idempotente)

```sql
INSERT INTO descuentolote
  (idLote, tipoDescuento, valor, fechaInicio, fechaFin, activo, motivo)
VALUES (?, ?, ?, ?, ?, ?, ?)
ON DUPLICATE KEY UPDATE
  tipoDescuento = VALUES(tipoDescuento),
  valor         = VALUES(valor),
  fechaInicio   = VALUES(fechaInicio),
  fechaFin      = VALUES(fechaFin),
  activo        = VALUES(activo),
  motivo        = VALUES(motivo),
  fechaModificacion = NOW();
```

### 2.4 Baja lógica y limpieza

```sql
-- Desactivar (no borra la campaña)
UPDATE descuentolote SET activo = 0, fechaModificacion = NOW() WHERE idLote IN (?);

-- Eliminar / limpiar definitivamente
DELETE FROM descuentolote WHERE idLote IN (?);
```

---

## 3. Cómo se contabiliza en la venta

`detalleventa.descuento` se guarda **por línea** (`descuentoUnitario * cantidad`), no por unidad:

```
brutoLinea     = unidades * precioUnitario          (producto.precio)
descuentoLinea = descuentoUnitario * unidades       ← campaña del lote despachado
subtotalLinea  = brutoLinea - descuentoLinea
subtotal       = Σ brutoLinea
descuentoTotal = Σ descuentoLinea
baseImponible  = subtotal - descuentoTotal
total          = baseImponible + (baseImponible * tasaImpuesto)
```

- `tasaImpuesto` la declara el POS (`0.13`). Sin ella, el backend usa `0`, igual que las ventas históricas.
- Si un lote **no** tiene campaña vigente, se conserva el descuento manual enviado por el POS (prorrateado por FEFO).
- Todo se hace en la **misma transacción** que bloquea el stock (`FOR UPDATE`) y descuenta `lote.stock`.

---

## 4. Endpoints (todos con JWT)

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| GET | `/api/DescuentoLote/GetLotes` | cualquier autenticado | Lotes FEFO + filtros `busqueda`, `vencimientoDesde`, `vencimientoHasta`, `nivelVencimiento`, `estadoDescuento`, `pagina`, `porPagina` |
| GET | `/api/DescuentoLote/Vigente/:idLote` | cualquier autenticado | `{ vigente, descuento }` |
| POST | `/api/DescuentoLote/Vigentes` | cualquier autenticado | Descuentos vigentes de `idsLote[]` (carrito del POS) |
| POST | `/api/DescuentoLote/Apply` | Admin, EncargadoInventario | Alta/edición individual o masiva |
| PATCH | `/api/DescuentoLote/Desactivar` | Admin, EncargadoInventario | `{ idsLote, activo }` |
| DELETE | `/api/DescuentoLote/Eliminar` | Admin, EncargadoInventario | `{ idsLote }` (body) |

`Apply` recibe:

```json
{
  "descuentos": [{
    "idLote": 12,
    "tipoDescuento": "porcentaje",
    "valor": 25,
    "activo": true,
    "motivo": "Promoción por vencimiento próximo",
    "fechaInicio": "2026-11-27T00:00",
    "fechaFin": "2026-12-31T23:59"
  }]
}
```

Validaciones de negocio: porcentaje `0..100`, monto `<= producto.precio`, `fechaFin >= fechaInicio`,
y rechazo de campañas sobre lotes inexistentes. El backend recalcula siempre los importes;
los totales enviados por el cliente nunca son autoridad.
