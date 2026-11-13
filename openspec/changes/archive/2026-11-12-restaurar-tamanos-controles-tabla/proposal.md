## Why
El cambio responsive de tablas aumentó algunos botones y controles según el viewport; se solicita conservar el nuevo layout responsive sin esos cambios de tamaño.

## What Changes
- Restaurar los tamaños compactos existentes en botones y controles de tablas.
- Mantener el layout responsive, la agrupación y el acceso a controles añadidos para pantallas estrechas.

## Impact
Componentes compartidos de tablas. Sin cambios de lógica, datos ni API.

## Acceptance Criteria
- Los botones existentes conservan sus variantes originales en cualquier ancho; los nuevos controles compactos usan `sm`.
- Los controles de paginación mantienen `h-8`/`size-8` en cualquier ancho.
- La estructura responsive y accesibilidad de los controles no se altera.
