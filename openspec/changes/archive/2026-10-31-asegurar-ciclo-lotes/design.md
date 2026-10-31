## Context

Ver `proposal.md` y `specs/ciclo-lotes/spec.md`. `lots` guarda cantidad inicial y actual; el alta no crea stock. Los movimientos actualizan lotes en la misma transacción que stock, pero la validación debe garantizar tenant/producto/variante/almacén y que productos `hasLots` traigan lote. `movement_items.lotId` y `kardex.lotId` usan referencias que hoy pueden quedar nulas ante borrado.

## Goals / Non-Goals

**Goals:** Asegurar que saldos de lote se originan y cambian mediante operaciones trazables y que historial retiene referencias estables.

**Non-Goals:** Selección FIFO, bloquear lotes vencidos, sumar nuevas políticas de caducidad o reparar registros ya inconsistentes.

## Decisions

- Hacer que el flujo de movimiento cree el saldo de lote de destino en transferencia preservando la trazabilidad de la partida original y su destino; descartar cambiar el almacén del lote existente, porque invalidaría el significado histórico del origen.
- Tratar metadatos de lote como información descriptiva y cantidades como saldo gobernado por movimientos. El alta crea `initialQuantity = 0` y `currentQuantity = 0`; `initialQuantity` registra la cantidad de la primera entrada real de esa fila de lote. Las entradas y transferencias posteriores no reescriben ese dato.
- En una transferencia, conservar una fila por almacén con el mismo número de lote; reutilizar la fila compatible de destino o crearla en cero. Los registros de salida/entrada del kardex comparten movimiento e ítem y referencian las filas de lote de origen y destino respectivamente. No agregar FK ni migración.
- Enlazar borrado a referencias y saldos: denegar borrado cuando haya saldo o historial, permitiendo cambios descriptivos; no confiar en `ON DELETE SET NULL` como estrategia de auditoría.
- Resolver transferencia primero con requisitos de `unificar-operaciones-inventario`; este cambio define solo invariantes específicos de lote para no duplicar contrato de atomicidad general.

## Risks / Trade-offs

- [El modelo identifica lote por número único dentro del almacén] → La transferencia reutiliza o crea una fila destino con número coincidente; probar la unicidad por empresa/producto/variante/almacén.
- [Referencias nulas o historial previo incompleto] → Proteger futuras eliminaciones y diagnosticar históricos sin inferir asignaciones ni corregirlos automáticamente.
- [Las formas actuales permiten cantidades iniciales en alta] → Cambiar de forma coordinada API y UI para evitar que un dato de formulario se interprete como saldo real.

## Migration Plan

Durante el desarrollo no consultar ni modificar datos reales. Antes del despliegue, ejecutar una auditoría de solo lectura de lotes, stock y referencias en el entorno autorizado; solicitar aprobación para cualquier reparación. Desplegar validación y flujo actualizado en conjunto; si falla el despliegue, no ejecutar borrados ni alterar registros anteriores.
