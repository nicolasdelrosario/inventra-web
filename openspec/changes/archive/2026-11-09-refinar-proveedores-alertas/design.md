# Design

## Context

Las páginas protegidas comparten navegación y deben preservar los permisos y datos de la empresa activa.

## Goals / Non-Goals

**Goals:** Consistencia visual, legibilidad y accesibilidad en las dos vistas.

**Non-Goals:** Cambios de comportamiento, mutaciones, permisos o componentes globales.

## Decisions

- Usar jerarquía tipográfica, superficies semánticas y divisores finos de los bloques ya adaptados, sin copiar marca ni paleta de Hallmark.
- Conservar los componentes y consultas de dominio; limitar los cambios visuales a las vistas afectadas.

## Risks / Trade-offs

- [Tablas anchas en móvil] → verificar desbordamiento global y desplazamiento interno.
- [Alertas con estados distintos] → comprobar vacío y contenido con datos aislados, sin afectar datos reales.
