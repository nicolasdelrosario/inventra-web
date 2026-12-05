# telemetria-del-navegador Specification

## Purpose
Registrar métricas de uso y rendimiento en los despliegues de Vercel y evitar solicitudes a sus endpoints desde compilaciones locales.

## Requirements

### Requirement: Carga de telemetría según el entorno
El layout raíz SHALL montar los clientes de Web Analytics y Speed Insights cuando la compilación indique un entorno de vista previa o producción de Vercel.

#### Scenario: Servir una compilación local
- **WHEN** una persona abre una página cuya compilación carece del indicador de despliegue de Vercel o indica desarrollo
- **THEN** el navegador MUST NOT solicitar los scripts de Web Analytics ni Speed Insights.

#### Scenario: Servir una vista previa o producción de Vercel
- **WHEN** una persona abre una página cuya compilación indica una vista previa o producción de Vercel
- **THEN** la aplicación SHALL cargar los dos clientes de telemetría mediante sus integraciones de Next.js.
