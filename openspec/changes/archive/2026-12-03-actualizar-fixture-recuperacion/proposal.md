# Proposal

## Why

La prueba optativa de migración de sesiones parte de un esquema que carece de `demo_spaces`. El código actual consulta esa tabla al resolver una sesión con empresa y al restablecer una contraseña. En ese fixture, la API devuelve `500` antes de verificar el comportamiento que cubre la prueba.

## What Changes

- Aplicar la migración existente de demo en la base desechable después de verificar las migraciones de recuperación.
- Conservar la validación del origen vacío, la reconstrucción desde el esquema histórico y las aserciones de sesión y recuperación.

## Impact

Preparación de una prueba de integración. No se modifican migraciones ni servicios de producto.
