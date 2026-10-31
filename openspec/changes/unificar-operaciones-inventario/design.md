## Context

Ver `proposal.md` y `specs/operaciones-inventario/spec.md`. Las rutas `/stocks/adjust` y `/stocks/transfer` actualizan stock directamente; `MovementsService.create` ya agrupa movimiento, partidas, stock/lotes y kardex en una transacción. El stock persistido es entero y mantiene `reservedQuantity`. El flujo de kardex toma lock sobre el registro de stock antes de leer el saldo anterior, por lo que no se presume corrupción por concurrencia ordinaria entre movimientos.

## Goals / Non-Goals

**Goals:** Unificar el registro de deltas por un camino transaccional, impedir consumo reservado, validar concurrencia y cubrir stock, lote e historial con pruebas.

**Non-Goals:** Cambiar la valoración contable o definir FIFO/promedio; vencimientos; reconciliar automáticamente datos históricos.

## Decisions

- Reutilizar `MovementsService.create` para ajustes y transferencias en vez de mantener una segunda escritura directa: evita dos fuentes de verdad. Se descarta un servicio paralelo de stock que reproduzca la actualización de kardex.
- Validar números enteros en los límites Zod y mantener unidades enteras coherentes con PostgreSQL `integer`; el cambio NO incluye conversión automática a decimales ni migración de esquema. Una futura necesidad de fracciones requiere decisión explícita y diseño de persistencia.
- Bloquear todas las claves de stock afectadas en orden determinista dentro de la transacción; esto serializa salidas y transferencias opuestas sin deadlocks por orden distinto. Las salidas verifican `quantity - reservedQuantity` bajo el lock.
- Mantener el contrato actual de ajuste como saldo final solicitado y calcular el delta bajo transacción/lock; registrar ese delta como entrada o salida. Esto evita un cambio incompatible en el formulario/API y conserva trazabilidad.
- Usar como balance cuantitativo anterior el stock físico bloqueado antes de cada mutación; no inferir valor monetario legado.
- Rechazar una salida con costo positivo cuando existe stock legado pero no balance monetario kardex; registrar un valor monetario inicial requerirá la decisión pendiente de `asegurar-kardex-e-historial`.
- Una transferencia de lote conserva el origen histórico y crea/reutiliza identidad destino solo dentro del mismo producto/variante y tenant; está prohibido asociar un lote con otro almacén mediante cambiar su `warehouseId` y dejar entradas previas apuntando al destino.

## Risks / Trade-offs

- [Ajuste a saldo final puede coincidir con el saldo actual] → Tratarlo como no-op idempotente: devolver el saldo sin crear movimiento vacío; cubrirlo en pruebas.
- [Datos actuales pueden contener reservas mayores que stock] → Rechazar nuevos invariantes con error informativo; diagnóstico separado, sin reescritura automática.
- [Carrera entre transferencia y movimiento concurrente] → La estrategia de lock/condición debe ser común al recurso stock y cubrir pruebas con concurrencia real.
- [Crear registro destino para lote puede chocar con número único] → Resolver identidad destino sin duplicar lote ni convertir una colisión en saldo duplicado.

## Migration Plan

No se presupone migración de esquema. Durante desarrollo no consultar bases reales ni cambiar datos existentes. Antes del despliegue, ejecutar una auditoría de solo lectura de cantidades fraccionarias, reservas mayores que stock y diferencias relevantes entre stock e historial; acordar manualmente cualquier reparación, sin corregir históricos automáticamente. Desplegar validaciones y transacciones junto con los callers de ajuste/transferencia; si la migración lógica falla, revertir la ruta nueva de API manteniendo historial existente intacto.
