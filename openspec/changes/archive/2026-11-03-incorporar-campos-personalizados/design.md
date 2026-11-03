## Context

Ver `proposal.md` y `specs/campos-personalizados/spec.md`. El esquema dispone de etiquetas, pero no define campos/valores personalizables. El alcance aprobado limita esta capacidad a productos y a los tipos texto, número, fecha y booleano.

## Goals / Non-Goals

**Goals:**
- Aislar definiciones y valores por empresa y validar entradas del servidor.
- Validar valores según el tipo y restringir la administración de definiciones a administradores.

**Non-Goals:**
- Reemplazar etiquetas o imponer almacenamiento EAV o un editor avanzado.

## Decisions

- Tratar definiciones y valores como conceptos separados, con producto como única entidad objetivo y tipos texto, número, fecha y booleano.
- Permitir administración de definiciones solo a administradores; validar valores en servidor y limitar lectura/escritura al tenant autenticado.
- Rechazar cualquier cambio de tipo y la eliminación si existen valores asociados, preservando definición y valores.

## Risks / Trade-offs

- [Riesgo] Un valor no coincide con el tipo declarado → [Mitigación] validar en el servidor antes de persistir.
- [Riesgo] Cambio de tipo invalida valores → [Mitigación] prohibir todo cambio de tipo.
- [Riesgo] Campo consultado sin tenant → [Mitigación] validación en servidor y pruebas de acceso cruzado.

## Migration Plan

No se requiere migración en fase de propuesta. Definir migración inicial y protección de compatibilidad una vez aprobadas entidades y tipos.
