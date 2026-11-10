# Design

## Context

Las tres vistas usan tablas de inventario y colores semánticos compartidos. El resultado depende de tema, superficie efectiva y estado del control.

## Goals / Non-Goals

**Goals:** Ratios reproducibles y límites claros de cobertura.

**Non-Goals:** Declarar conformidad completa o alterar datos de usuarios.

## Decisions

- Medir en navegador con colores efectivos y composición de transparencias; distinguir controles inactivos de texto ordinario.
- Usar PostgreSQL y cuentas sintéticas aisladas; documentar los roles realmente probados.

## Risks / Trade-offs

- [Muestreo limitado] → listar elementos, temas y estados no medidos.
- [Cambios globales] → documentar hallazgos y planificar por separado cualquier corrección transversal.
