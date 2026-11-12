# Proposal

## Why

Inventra ya tiene las rutas `/terminos` y `/privacidad` definidas y el footer contiene sus enlaces, pero las rutas no existen y el grupo legal se oculta. Se necesitan páginas públicas reales con información genérica del producto y el contacto que el sitio ya publica.

## What Changes

- Crear páginas públicas responsive para términos y privacidad con contenido genérico ajustado al funcionamiento conocido de Inventra.
- Mostrar los enlaces legales existentes en el footer y permitir el acceso tanto a visitantes como a usuarios autenticados sin redirigirlos al dashboard.
- Retirar los borradores Markdown internos que serán reemplazados por las páginas.
- No inventar proveedor de infraestructura, retención, respaldos ni garantías; omitirlos o describirlos sin prometer condiciones no confirmadas.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `flujos-cuenta-navegacion`: las páginas legales genéricas pueden publicarse con la identidad de marca y canales de contacto ya configurados, sin esperar a completar datos operativos no disponibles; deben mantenerse accesibles públicamente y no presentar promesas no verificadas.

## Impact

- Rutas App Router `/terminos` y `/privacidad`, `src/proxy.ts`, `src/core/routes.ts` y footer.
- Elimina `docs/legal/*-borrador-interno.md`.
- Sin cambios de APIs, dependencias ni datos.
