# Design

## Context

Las páginas visuales fueron verificadas en distintos bloques y los estados probados difieren por ruta y rol.

## Goals / Non-Goals

**Goals:** Cobertura trazable y priorización de estados no verificados.

**Non-Goals:** Afirmar conformidad exhaustiva o modificar reglas de inventario y acceso.

## Decisions

- Registrar una fila por página, permiso, evidencia archivada y estados pendientes; tratar 404 como estado adicional.
- Utilizar registros y servidor locales aislados para las pruebas nuevas; no tocar datos reales.

## Risks / Trade-offs

- [Cobertura parcial] → registrar explícitamente los estados y roles no probados.
- [Transacciones de inventario] → no realizar operaciones reales ni modificar existencias de usuarios.
