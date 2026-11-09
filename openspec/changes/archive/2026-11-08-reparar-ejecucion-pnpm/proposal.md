# Proposal

## Why

Los comandos del proyecto se bloquean antes de ejecutarse porque pnpm 11 intenta instalar dependencias y encuentra políticas de scripts sin revisar.

## What Changes

- Resolver explícitamente los marcadores de scripts de dependencias, manteniendo el bloqueo estricto para dependencias no revisadas.
- Verificar `pnpm lint`, `pnpm typecheck` y `pnpm build`; no modificar versiones ni habilitar scripts globalmente.

## Capabilities

### New Capabilities

Ninguna: es una corrección de herramientas, sin cambio de comportamiento de producto.

### Modified Capabilities

Ninguna.

## Impact

Política local del workspace pnpm y validaciones. No afecta autenticación, datos ni API.
