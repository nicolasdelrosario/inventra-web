## Why

Las instrucciones actuales no definen cómo consolidar en Git los cambios terminados. Documentar una convención evita commits difíciles de revisar y reduce el riesgo de incluir trabajo ajeno.

## What Changes

- Definir cuándo y cómo crear commits para features, correcciones y otros cambios completados.
- Documentar el formato de mensaje usado por el repositorio y límites seguros de staging y publicación.

**Criterios de aceptación:** AGENTS.md instruye crear commits correspondientes tras completar y verificar un cambio, usa mensajes en inglés con tipo, gitmoji textual y descripción, limita el staging al alcance propio, y prohíbe push sin solicitud explícita.

**Fuera de alcance:** crear commits o push para trabajo existente o para este cambio documental; modificar historial, automatizar commits o imponer cambios de producto.

## Capabilities

### New Capabilities
- `flujo-commits`: Convención para consolidar y verificar cambios del repositorio mediante commits.

### Modified Capabilities

## Impact

AGENTS.md y los artefactos OpenSpec de esta propuesta. No afecta código, APIs, dependencias ni datos.
