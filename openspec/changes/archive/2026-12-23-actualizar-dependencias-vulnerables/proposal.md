## Why

`pnpm audit --prod` informa 192 avisos, 11 de ellos críticos. Next.js 16.1.6 está afectado por fallos de ejecución remota y de omisión del proxy que ya tienen corrección publicada. Parte del resto llega por paquetes que el código no importa.

## What Changes

- Actualizar Next.js y su configuración de ESLint a la versión corregida de la misma rama mayor.
- Retirar `better-auth`, `add`, `date-fns` y `drizzle-zod`, que ningún archivo importa.
- Declarar `shadcn` como dependencia de desarrollo: solo aporta la hoja de estilos que se compila en el build.
- Actualizar las dependencias transitivas con corrección compatible.

Queda fuera de alcance cambiar versiones mayores o sustituir bibliotecas en uso.

## Acceptance Criteria

- `pnpm audit --prod` no informa avisos críticos ni altos.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build` terminan correctamente.

## Capabilities

El cambio conserva el comportamiento especificado.

## Impact

`package.json` y `pnpm-lock.yaml`.
