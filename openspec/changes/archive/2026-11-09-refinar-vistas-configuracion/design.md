# Design

## Context

Las cuatro vistas consultan información según la empresa y los permisos de la sesión.

## Goals / Non-Goals

**Goals:** Coherencia editorial, estructura accesible y controles existentes utilizables.

**Non-Goals:** Cambiar autorización, mutaciones o componentes compartidos.

## Decisions

- Adaptar títulos, espaciado y divisores al patrón operativo existente, sin copiar la marca ni la paleta de Hallmark.
- Mantener formularios y tablas y corregir únicamente estructura local.

## Risks / Trade-offs

- [Tablas y formularios móviles] → verificar desbordamiento y controles en navegador.
- [Configuración sensible] → verificar con datos aislados sin alterar datos reales.
