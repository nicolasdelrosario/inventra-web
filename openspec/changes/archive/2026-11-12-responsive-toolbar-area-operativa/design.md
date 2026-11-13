# Design

## Context

Las toolbars básica y avanzada comparten un patrón flex con columnas a tamaños pequeños y cambian a filas desde `sm`; sus consumidores incluyen 15 tablas. Movimientos compone acciones, sort y filtros avanzados, y comparte controles de exportación. La tabla ya encapsula su ancho con `min-w-0` y la superficie de datos tiene overflow propio; el problema descrito se concentra en espacio y reflujo de controles.

## Goals / Non-Goals

**Goals:** adaptar toolbars y controles comunes al ancho real, incluidos los consumidores de Movimientos y la tabla/paginación; verificar cinco breakpoints con sidebar.

**Non-Goals:** modificar datos, consultas, APIs, permisos, semántica de exportación o comportamiento de navegación del sidebar.

## Decisions

- Resolver primero en componentes compartidos y ajustar estilos específicos de consumidores solo si una composición no puede refluír por sí sola. Esto cubre consumidores existentes y futuros frente a correcciones duplicadas por módulo.
- En espacios estrechos, agrupar filtros en un control desplegable con contador de filtros activos y las opciones de exportación en un menú, conservando la acción principal accesible; en espacios amplios mantener controles visibles cuando quepan. Evitar rediseños aislados por módulo que multipliquen variaciones.
- Verificar con sidebar abierto y cerrado en 320, 390, 768, 1024 y desktop; los breakpoints describen viewport, mientras que el ancho disponible del contenido determina el reflujo.
- Mantener roles, nombres accesibles, orden del DOM/foco, gating de `canCreate` y handlers actuales; cambios responsive no deben alterar contratos funcionales.

## Risks / Trade-offs

- [Los breakpoints pueden variar con el ancho ocupado por sidebar] → probar tanto estado abierto como cerrado y priorizar el ancho del contenedor sobre supuestos del viewport.
- [Diferencias entre toolbar básica/avanzada o acciones de módulos] → recorrer todos los 15 consumidores y revisar Movimientos en ambos modos de filtros.

## Migration Plan

No hay migración de datos ni cambio de API. Publicar el ajuste visual junto al código; rollback consiste en revertir exclusivamente estilos/componentes responsive.
