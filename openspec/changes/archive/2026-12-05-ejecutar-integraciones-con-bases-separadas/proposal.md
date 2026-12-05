## Why

Acceso, recuperación HTTP y las suites multiempresa leen la misma variable de PostgreSQL aunque cada grupo exige un nombre de base distinto. Esto impide activar los tres grupos en una ejecución de la suite.

## What Changes

- Dar a Acceso y Recuperación HTTP variables propias que prevalezcan sobre la configuración heredada.
- Comprobar la ejecución conjunta en bases locales desechables, con los controles de aislamiento existentes.
- Actualizar la comprobación de recuperación SMTP para que una cuenta sin membresías verifique el acceso a la creación de su primera empresa.

## Capabilities

### New Capabilities

### Modified Capabilities

- `verificacion-integracion-local` incorpora la configuración independiente de los grupos PostgreSQL.

## Impact

El alcance comprende la configuración de las pruebas locales. El código de aplicación y las bases de despliegue quedan fuera de alcance.
