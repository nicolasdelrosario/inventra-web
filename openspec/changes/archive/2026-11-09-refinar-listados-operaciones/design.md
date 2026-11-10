# Design

## Context

Movimientos y kardex usan tablas compartidas; órdenes tiene formulario y tabla propios, y anida un `<main>` dentro del landmark del layout protegido.

## Goals / Non-Goals

**Goals:** Coherencia editorial, accesibilidad estructural y conservación de controles.

**Non-Goals:** Modificar transacciones, permisos, tablas compartidas o detalles de registros.

## Decisions

- Usar encabezados y divisores locales consistentes con inventario y almacenes, evitando cambios globales.
- Conservar estructura del formulario y consultas; sustituir el `<main>` anidado de órdenes por un contenedor neutro.

## Risks / Trade-offs

- [Tablas anchas en móvil] → comprobar desbordamiento global y desplazamiento interno.
- [Operaciones de inventario] → verificar controles en entorno aislado sin enviar transacciones.
