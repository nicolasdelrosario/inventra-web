# Proposal

## Why

La integración de aislamiento de tenant detectó que una salida con costo positivo puede consumir stock legado cuyo valor monetario no está aprobado. Esto registra un valor de kardex inventado y contradice los requisitos existentes de operaciones y kardex.

## What Changes

- Rechazar cualquier movimiento con costo positivo sobre saldo positivo de una clave con kardex legado sin secuencia ni valor inicial aprobado.
- Garantizar que el rechazo no deje cambios en movimiento, stock ni kardex.
- Fuera de alcance: migrar saldos históricos o aprobar valores iniciales automáticamente.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `kardex-e-historial`: aplicar el rechazo de costo positivo a movimientos de entrada y salida y preservar los saldos ante el rechazo.

## Acceptance Criteria

- Entradas y salidas con costo positivo se rechazan cuando el stock positivo tiene historial sin secuencia y carece de saldo inicial monetario aprobado.
- El rechazo revierte movimiento, cambio de stock e incremento de secuencia; la integración PostgreSQL confirma los valores previos.
- Movimientos con costo cero y movimientos sobre saldos con secuencia válida conservan su comportamiento actual.

## Impact

- `src/models/kardex/mvc/service.ts`, `tests/tenant-isolation.integration.test.ts` y el fixture de `tests/audit-indirect-movements.integration.test.ts`.
- No cambia esquema, API pública, migraciones ni dependencias.
