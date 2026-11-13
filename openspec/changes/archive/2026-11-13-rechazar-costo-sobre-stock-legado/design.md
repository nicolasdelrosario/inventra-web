# Design

## Context

Ver `proposal.md` y el requisito existente en `openspec/specs/kardex-e-historial/spec.md`. Las operaciones de movimiento ya ejecutan actualización de stock y escritura de kardex en una transacción.

## Goals / Non-Goals

**Goals:** aplicar la validación existente de saldo monetario desconocido tanto a entradas como a salidas con costo positivo.

**Non-Goals:** reconstruir la valoración histórica ni cambiar la política para movimientos sin costo.

## Decisions

- Evaluar `hasUnknownPositiveValue` para todo movimiento con costo positivo, no solo entradas. Para una salida el costo no puede derivarse con seguridad de un saldo monetario anterior desconocido.
- Mantener la validación en `KardexService.createEntry`; su excepción aborta la transacción que también modifica stock y crea movimiento.
- Usar la integración PostgreSQL de tenant existente para verificar entradas, salidas y ausencia de escrituras, sin agregar fixtures redundantes.
- Mantener aislado el fixture de recepción de compra respecto del ajuste previo sin costo; así la prueba de auditoría no depende de un saldo deliberadamente no valorizado.
- Alinear aserciones obsoletas de esa integración con el cálculo de promedio ponderado existente y con el error real de asignación FEFO cuando no hay lotes disponibles; no se cambia la política de producción.

## Risks / Trade-offs

- [Riesgo] también se rechacen salidas históricas con un costo unitario informado aunque la cantidad pudiera agotarse → es intencional hasta aprobar un saldo inicial monetario, como exige el requisito.

## Migration Plan

No requiere migración. Las claves afectadas necesitan un saldo inicial monetario aprobado por el proceso operativo existente antes de registrar eventos con costo.
