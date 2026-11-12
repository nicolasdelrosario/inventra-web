# Design

## Context

Los dos documentos existentes son borradores internos. El producto es una aplicación SaaS multiempresa para inventario; la configuración incorpora analítica y métricas de rendimiento de Vercel, almacenamiento compatible con S3 para adjuntos y correo SMTP. No se ha confirmado en qué proveedor ni región corre cada servicio en producción.

## Goals / Non-Goals

**Goals:** explicar el producto y el tratamiento conocido de datos en lenguaje sencillo, distinguiendo hechos verificados de datos por completar.

**Non-Goals:** publicar los documentos, dar asesoría legal, determinar bases jurídicas o plazos por cuenta propia, ni prometer disponibilidad, respaldos, eliminación definitiva o residencia de datos no verificados.

## Decisions

- Actualizar los archivos Markdown existentes en `docs/legal/`; no crear rutas ni componentes web.
- Describir categorías de datos observables en el modelo y funcionalidades actuales: usuarios, empresas y membresías, inventario, actividad de auditoría, invitaciones, reportes CSV y metadatos/archivos adjuntos.
- Mencionar analítica, métricas, correo y almacenamiento como servicios técnicos identificados en el código, aclarando que proveedor contractual, ubicación, transferencias y condiciones deben verificarse en despliegue.
- Mantener los marcadores de identidad/contacto y la advertencia visible de revisión legal antes de todo uso externo.
- No cambiar especificaciones de comportamiento: este alcance es documentación únicamente.

## Risks / Trade-offs

- El código no confirma prácticas de producción ni todas las bases/retenciones aplicables → redactar esas partes como pendientes de validación, no como promesas.
- Una descripción clara aún puede no satisfacer obligaciones legales específicas → mantener el estado de borrador y exigir revisión profesional antes de publicar.
