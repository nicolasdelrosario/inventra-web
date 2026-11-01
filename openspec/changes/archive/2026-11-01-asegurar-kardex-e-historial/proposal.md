## Why

El kardex se ordena por `createdAt`, que puede empatar entre varias partidas, y sus saldos acumulados dependen de un orden estable. Asimismo, borrados en cascada de entidades referenciadas pueden eliminar movimientos y registros históricos.

## What Changes

- Persistir secuencia monotónica por clave de inventario, asignada al actualizar saldo bajo serialización y dentro de la misma transacción; usarla para cálculo e historial, sin confiar en UUID o timestamps.
- Mantener importes expresados en céntimos y definir la consistencia aritmética del valor por evento sin inventar una política de valoración.
- Preservar historial ante borrado de productos, variantes, almacenes y lotes ya referenciados; preferir desactivación/protección cuando corresponda.
- Dejar eventos históricos sin secuencia identificados en un diagnóstico de solo lectura; no inventar su orden pasado ni recomputar saldos automáticamente.
- Bloquear costos positivos nuevos en claves con historial sin secuencia hasta contar con un saldo monetario inicial aprobado. Reconciliaciones y movimientos compensatorios quedan fuera de este cambio.
- Fuera de alcance: elegir una política contable de costo, recostear históricos o reconstruir automáticamente datos previos.

## Acceptance Criteria

- Cada cambio nuevo de stock asigna en la misma transacción una secuencia monotónica por clave inventario bajo serialización, y el cálculo/historial usa esa secuencia, no UUID ni timestamp, como orden real. (Ver [Orden total y saldos consecutivos](specs/kardex-e-historial/spec.md#requirement-orden-total-y-saldos-consecutivos).)
- Varias partidas de una misma clave en una transacción y transacciones concurrentes conservan balances consecutivos en orden de actualización, incluso si `createdAt` no refleja ese orden. (Ver escenarios de partidas y transacciones concurrentes en [Orden total y saldos consecutivos](specs/kardex-e-historial/spec.md#requirement-orden-total-y-saldos-consecutivos).)
- El historial previo sin secuencia queda en diagnóstico; no se le inventa orden ni se recomputan balances sin plan aprobado. (Ver [Historial anterior sin secuencia](specs/kardex-e-historial/spec.md#scenario-historial-anterior-sin-secuencia).)
- Los registros históricos asociados no se destruyen al eliminar entidades referenciadas y los importes permanecen en céntimos sin imponer FIFO o costo promedio. (Ver [Preservar historial referenciado](specs/kardex-e-historial/spec.md#requirement-preservar-historial-referenciado) y [Valores en céntimos sin imponer valoración](specs/kardex-e-historial/spec.md#requirement-valores-en-céntimos-sin-imponer-valoración).)
- Los costos positivos se rechazan para claves con historial legado sin secuencia y el diagnóstico paginado solo informa discrepancias, sin escribir cambios ni reconciliar.

## Capabilities

### New Capabilities
- `kardex-e-historial`: orden, consistencia y preservación del historial de inventario.

### Modified Capabilities

## Impact

`src/models/kardex/`, `src/models/movements/`, módulos de productos, variantes, almacenes y lotes, y `src/server/db/schema.ts`; migraciones potenciales y pruebas de integración. El ordenamiento debe coordinarse con `unificar-operaciones-inventario` y `asegurar-ciclo-lotes`. Aislamiento y acceso se rigen por `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`.
