# Design

## Decisions

- Emitir un mensaje fijo de diagnóstico en las ramas de fallo inesperado. Usar la ruta registrada en Elysia para identificar la operación sin conservar valores de parámetros ni de la consulta.
- Mantener las ramas de errores de negocio, cuota y validación, con sus respuestas actuales. Evitar volcar la petición o la excepción en cualquier rama.
