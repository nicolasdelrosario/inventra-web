# Proposal

## Why

Los controles de filtros activos ocupan 32 px mientras las acciones `sm` cercanas miden 28 px, y el botón para retirar un filtro carece de nombre accesible específico. Uniformarlos evita desalineación y mejora la identificación por tecnologías de asistencia.

## What Changes

- Normalizar campo, operador, valor, quitar, reiniciar y trigger al alto estándar de 28 px sin clipping ni pérdida funcional.
- Dar al botón X de cada filtro un nombre accesible específico.
- No cambiar lógica de filtros, permisos ni comportamiento dependiente del viewport.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `filtros-y-exportacion`: presentación y accesibilidad de filtros activos.

## Impact

- `src/components/data-table/data-table-filter-menu.tsx` y sus 15 consumidores; sin cambios de API ni dependencias.
