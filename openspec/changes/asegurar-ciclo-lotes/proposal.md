## Why

La creación de lotes actualmente admite cantidades independientes del stock y su eliminación puede borrar referencias del historial o perder trazabilidad. Los movimientos no aseguran el lote requerido por productos configurados con lotes, ni una transferencia por lote representa de forma fiable el mismo lote en dos almacenes.

## What Changes

- Definir ciclo de vida de lotes, su asociación con producto, variante, almacén y movimientos que modifican existencias.
- Requerir lote válido para productos con `hasLots`; crear saldo inicial únicamente mediante una entrada de inventario, no mediante metadatos de lote aislados.
- Proteger lotes usados o con saldo de edición/borrado arbitrarios y preservar referencias históricas; mantener datos descriptivos editables sin cambiar cantidades.
- Definir transferencia por lote con destino y saldo trazables, sin duplicar disponibilidad ni asignar FIFO automáticamente.
- Alcance fuera: selección automática de lote, reglas de caducidad/bloqueo y reparación de registros históricos sin aprobación.

## Acceptance Criteria

- Todo movimiento de un producto con lotes identifica un lote del mismo tenant, producto, variante y almacén; el sistema no asigna lotes automáticamente. (Ver [Lote válido por ámbito y producto](specs/ciclo-lotes/spec.md#requirement-lote-válido-por-ámbito-y-producto).)
- La transferencia reduce el saldo del lote en origen y acredita exactamente la misma cantidad para el lote trazable en destino, sin duplicar saldo. (Ver [Cantidad de lote consistente con stock](specs/ciclo-lotes/spec.md#requirement-cantidad-de-lote-consistente-con-stock).)
- Crear metadatos de lote no crea stock; el saldo solo se origina por entrada registrada, y el borrado con saldo o referencias se deniega. (Ver [Alta y conservación de lotes](specs/ciclo-lotes/spec.md#requirement-alta-y-conservación-de-lotes).)
- Accesos a lotes de otra empresa se deniegan sin revelar ni modificar sus datos. (Ver [Acceso a lotes aislado](specs/ciclo-lotes/spec.md#requirement-acceso-a-lotes-aislado).)

## Capabilities

### New Capabilities
- `ciclo-lotes`: ciclo consistente de creación, uso, transferencia y conservación de lotes.

### Modified Capabilities

## Impact

`src/models/lots/`, `src/models/movements/`, `src/models/movement-items/`, `src/models/stocks/`, `src/models/kardex/` y `src/server/db/schema.ts`. La trazabilidad histórica de kardex se especifica también en `asegurar-kardex-e-historial`; los invariantes transaccionales compartidos corresponden a `unificar-operaciones-inventario`. Aislamiento multiempresa y autorización se rigen por `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`.
