## Context

El CLI global OpenSpec 1.12.0 ya está disponible y `openspec init` ofrece configuración no interactiva. El repositorio no tenía una raíz OpenSpec. La motivación está en `proposal.md`.

## Goals / Non-Goals

**Goals:** habilitar el flujo `spec-driven` con integración OpenCode y contexto de proyecto acotado a hechos conocidos.

**Non-Goals:** instalar dependencias, alterar código de producto o inferir especificaciones funcionales a partir de una auditoría.

## Decisions

- Usar `openspec init --tools opencode --language Spanish --profile core --no-animation`, sin `--force`, para conservar archivos existentes.
- Usar `skip_specs: true` en esta propuesta porque el bootstrap de herramientas no modifica comportamiento observable del producto; las propuestas funcionales futuras deberán declarar sus capacidades.
- Mantener la configuración del CLI global fuera del repositorio y guardar solo configuración e integración propias del proyecto.

## Risks / Trade-offs

- El contexto resume convenciones conocidas y puede quedar desactualizado → revisarlo cuando evolucione el stack o la organización.
- Los comandos y skills generados pueden evolucionar con futuras versiones del CLI → revisar el flujo documentado antes de actualizar OpenSpec.
