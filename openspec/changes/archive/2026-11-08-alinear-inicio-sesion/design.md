# Design

## Context

Ver `proposal.md`. El layout de acceso existente también se usa en recuperación y onboarding, por lo que un cambio global alteraría rutas no solicitadas.

## Goals / Non-Goals

**Goals:** armonizar login con la portada sin afectar las acciones de acceso.

**Non-Goals:** cambiar las demás pantallas o las reglas de autenticación.

## Decisions

- Introducir una variante de presentación solo para login; mantener la variante existente para las demás rutas.
- Mostrar el mensaje editorial en escritorio y priorizar el formulario en móvil; adaptar el enlace de recuperación al contraste en modo oscuro.
- Conservar la gestión de formulario y la mutación sin cambios; verificar estados con una respuesta simulada sin acceder a cuentas.

## Risks / Trade-offs

- [Inconsistencia temporal entre login y otras pantallas] → dejar el cambio de esas rutas fuera del alcance y no presentar esta revisión como auditoría integral de autenticación.
