# Design

## Context

El filtro por comandos comparte el modelo de filtro con el parser de URL y `filter-columns`. El servidor espera dos posiciones para `isBetween` en filtros numéricos y valida esa forma explícitamente.

## Goals / Non-Goals

- Ajustar el valor al cambiar de operador numérico, manteniendo el valor actual donde corresponda.
- Conservar intactas las variantes de fecha y sus operadores de rango.
- No cambiar la validación backend ni aceptar arreglos malformados.

## Decisions

- Normalizar el valor en la actualización del operador: escalar → `[valor, ""]`; rango → primer límite disponible como escalar. Si no hay límite, usar cadena vacía.
- Mantener en backend las validaciones existentes; verificar por pruebas el formato serializado y el rechazo de formas inválidas.

## Risks

La interfaz puede tener otros puntos de edición de operador (lista avanzada); revisar callers y aplicar la transición donde comparten estado.
