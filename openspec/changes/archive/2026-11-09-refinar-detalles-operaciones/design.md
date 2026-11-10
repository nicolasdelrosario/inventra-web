# Design

## Context

El movimiento usa cabecera e información con esqueletos; la orden presenta información, acciones por estado, formulario y adjuntos dentro de un landmark anidado.

## Goals / Non-Goals

**Goals:** Jerarquía consistente y navegación accesible conservando estados de dominio.

**Non-Goals:** Cambiar permisos, cálculos, mutaciones o tablas compartidas.

## Decisions

- Usar jerarquía y divisores de la ficha de producto ya validada; conservar contenido y controles existentes.
- Ajustar esqueletos de movimiento y sustituir el landmark anidado de órdenes por un contenedor.

## Risks / Trade-offs

- [Estados de una orden] → verificar presentación y acciones con registros sintéticos, sin procesar recepciones.
- [Tablas anchas] → comprobar desbordamiento global y conservar desplazamiento interno.
