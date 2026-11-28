-- ============================================================================
-- Farmacia Dr. Osvaldo · dbfarmacia
-- Tabla: descuentolote (campañas de descuento por lote)
-- Motor: MariaDB / InnoDB / utf8mb4
--
-- Un lote tiene como máximo UNA campaña de descuento (UNIQUE en idLote).
-- La vigencia se calcula siempre en el momento de la venta:
--   activo = 1 AND (fechaInicio IS NULL OR fechaInicio <= NOW())
--               AND (fechaFin IS NULL OR fechaFin >= NOW())
--
-- Aplicar con:
--   mysql -u <user> -p -P 3307 dbfarmacia < backend/sql/002_descuentolote.sql
-- ============================================================================

CREATE TABLE IF NOT EXISTS `descuentolote` (
  `idDescuentoLote` int(11) NOT NULL AUTO_INCREMENT,
  `idLote` int(11) NOT NULL,
  `tipoDescuento` enum('porcentaje','monto') NOT NULL,
  `valor` decimal(10,2) NOT NULL,
  `fechaInicio` datetime DEFAULT NULL,
  `fechaFin` datetime DEFAULT NULL,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `motivo` varchar(150) DEFAULT NULL,
  `fechaCreacion` datetime NOT NULL DEFAULT current_timestamp(),
  `fechaModificacion` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`idDescuentoLote`),
  UNIQUE KEY `uq_descuentolote_lote` (`idLote`),
  KEY `idx_descuentolote_vigencia` (`activo`, `fechaInicio`, `fechaFin`),
  CONSTRAINT `fk_descuentolote_lote` FOREIGN KEY (`idLote`) REFERENCES `lote` (`idLote`) ON DELETE CASCADE,
  CONSTRAINT `chk_descuentolote_valor` CHECK (`valor` >= 0),
  -- Un porcentaje no puede superar el 100%; un monto se valida contra
  -- producto.precio en la capa de servicio (CHECK no puede cruzar tablas).
  CONSTRAINT `chk_descuentolote_porcentaje` CHECK (`tipoDescuento` <> 'porcentaje' OR `valor` <= 100),
  CONSTRAINT `chk_descuentolote_fechas` CHECK (
    `fechaFin` IS NULL OR `fechaInicio` IS NULL OR `fechaFin` >= `fechaInicio`
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- Consultas útiles de verificación
-- ----------------------------------------------------------------------------
-- SELECT dl.*, l.numeroLote, p.nombreComercial, p.precio
-- FROM descuentolote dl
-- INNER JOIN lote l ON l.idLote = dl.idLote
-- INNER JOIN producto p ON p.idProducto = l.idProducto
-- WHERE dl.activo = 1
--   AND (dl.fechaInicio IS NULL OR dl.fechaInicio <= NOW())
--   AND (dl.fechaFin IS NULL OR dl.fechaFin >= NOW())
-- ORDER BY l.fechaVencimiento ASC;
