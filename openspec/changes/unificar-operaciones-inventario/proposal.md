## Why

Las operaciones directas de ajuste y transferencia cambian existencias sin generar movimiento, lote ni kardex, por lo que no dejan una trazabilidad uniforme. Además, las cantidades aceptan decimales aunque la persistencia usa enteros y las reglas actuales permiten inconsistencias con reservas.

## What Changes

- Definir que ajustes, entradas, salidas y transferencias mantengan en una transacción stock, movimiento, partidas, lote cuando aplique y kardex.
- Rechazar cantidades no enteras o no positivas donde la operación represente unidades; conservar ajustes explícitos de saldo cero si el dominio los requiere, sin permitir incoherencia de reservas.
- Prevenir salidas/transferencias que excedan el stock disponible y resolver concurrencia de transferencias mediante actualización condicional/serialización apropiada.
- Especificar transferencia por lote con conservación de trazabilidad y saldo por almacén, sin asignación automática FIFO.
- Alcance fuera: métodos de valoración contable, FIFO/promedio de costo, bloqueo por vencimiento y reparación automática de datos históricos.

## Acceptance Criteria

- Toda mutación de existencias persiste stock, movimiento, partidas, lote aplicable y kardex atómicamente; un fallo revierte el conjunto. (Ver [Cambios de stock trazables y atómicos](specs/operaciones-inventario/spec.md#requirement-cambios-de-stock-trazables-y-atómicos).)
- Las solicitudes con cantidad fraccionaria o reserva mayor al saldo se rechazan sin mutaciones; salidas y transferencias concurrentes no producen saldo negativo ni consumen reservas. (Ver [Cantidades enteras y disponibilidad no reservada](specs/operaciones-inventario/spec.md#requirement-cantidades-enteras-y-disponibilidad-no-reservada) y [Transferencia atómica con disponibilidad concurrente](specs/operaciones-inventario/spec.md#requirement-transferencia-atómica-con-disponibilidad-concurrente).)
- Una transferencia confirmada resta del origen y acredita exactamente lo mismo al destino, con historial vinculado en ambas ubicaciones. (Ver [Transferencia atómica con disponibilidad concurrente](specs/operaciones-inventario/spec.md#requirement-transferencia-atómica-con-disponibilidad-concurrente).)
- Referencias de otra empresa o solicitudes de un rol sin permiso se rechazan sin exponer ni modificar datos. (Ver [Aislamiento y autorización de operaciones](specs/operaciones-inventario/spec.md#requirement-aislamiento-y-autorización-de-operaciones).)

## Capabilities

### New Capabilities
- `operaciones-inventario`: coherencia transaccional de las operaciones que modifican existencias.

### Modified Capabilities

## Impact

`src/models/stocks/`, `src/models/movements/`, `src/models/movement-items/`, `src/models/kardex/`, controladores API y pruebas de integración. No requiere cambio de esquema ni migración; las verificaciones PostgreSQL usan una base desechable. Debe respetar aislamiento y roles de `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`.
