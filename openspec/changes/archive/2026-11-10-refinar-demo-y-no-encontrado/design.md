# Design

## Context

El acceso usa un shell editorial con marca y acciones claras. Demo y 404 usan animaciones, degradados y superficies distintas.

## Goals / Non-Goals

**Goals:** Orientación clara y consistencia de identidad en ambos estados.

**Non-Goals:** Habilitar registro, demo o modificar el comportamiento de navegación.

## Decisions

- Reutilizar `AuthLayout` en demo; conservar sus enlaces y mensajes.
- Simplificar el 404 a contenido estático, superficies neutras y acciones existentes, manteniendo accesibilidad en contextos públicos y protegidos.

## Risks / Trade-offs

- [404 dentro del área protegida] → comprobar landmarks y navegación tanto en rutas públicas como en detalles inexistentes.
- [Contacto externo] → conservar identificación de WhatsApp y protección de la pestaña externa.
