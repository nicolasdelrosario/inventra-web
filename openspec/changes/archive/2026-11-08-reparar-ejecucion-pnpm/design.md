# Design

## Context

Los cuatro marcadores en `pnpm-workspace.yaml` no son decisiones booleanas; pnpm 11 aplica comprobación estricta a scripts no revisados.

## Goals / Non-Goals

**Goals:** permitir los comandos del proyecto con decisiones explícitas y acotadas a las versiones del lockfile.

**Non-Goals:** desactivar globalmente la protección de scripts o cambiar dependencias.

## Decisions

- Autorizar los scripts de las versiones bloqueadas de `esbuild`, `sharp` y `unrs-resolver`, que preparan o verifican binarios nativos, y rechazar el postinstall de `msw`, que solo copia un service worker cuando está configurado y no es necesario para este proyecto. Mantener `strictDepBuilds` por defecto.
- Limitar la autorización a versiones concretas para que futuras versiones requieran revisión.

## Risks / Trade-offs

- [Scripts de terceros ejecutables] → limitar a paquetes y versiones revisadas, sin habilitación global; advertir que `sharp` puede compilar si se solicita una instalación desde código fuente.
- [Rechazo de MSW] → si se añade un worker de navegador se tendrá que inicializar explícitamente y revisar la política.
