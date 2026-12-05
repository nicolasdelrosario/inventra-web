## Why

La aplicación carga los clientes de analítica de Vercel incluso al ejecutarse fuera de un despliegue de Vercel. En un servidor local iniciado con `next start` sus endpoints devuelven 404 en cada visita.

## What Changes

- Cargar Web Analytics y Speed Insights cuando Vercel identifica la compilación como una vista previa o producción.

## Capabilities

### New Capabilities

- `telemetria-del-navegador` determina en qué entornos se cargan los clientes de Vercel.

## Impact

Layout raíz y solicitudes de scripts del navegador.
