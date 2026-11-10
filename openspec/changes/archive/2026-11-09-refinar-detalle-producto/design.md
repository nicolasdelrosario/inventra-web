# Design

## Context

El detalle obtiene datos por empresa y muestra cabecera, información, adjuntos y tablas de relaciones con estados de carga independientes.

## Goals / Non-Goals

**Goals:** Jerarquía consistente con el resumen y los listados, legibilidad en tamaños estrechos y controles identificables.

**Non-Goals:** Cambios de datos, permisos, formularios, tablas compartidas o comportamiento de inventario.

## Decisions

- Aplicar jerarquía tipográfica y reglas discretas como en Hallmark y el dashboard, sin añadir contenido ni decoración comercial.
- Conservar consultas, enlaces, botones y componentes de dominio, adaptando solo su presentación local y esqueletos asociados.

## Risks / Trade-offs

- [Nombres y valores largos] → permitir ajuste de texto y revisar anchuras estrechas.
- [Cambios en controles existentes] → comprobar edición, retorno y secciones con datos sintéticos, conservando autorización del servidor.
