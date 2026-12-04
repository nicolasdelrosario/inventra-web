# Proposal

## Why

El entorno interpreta `COOKIE_SECURE=false` como verdadero y el inicio de sesión usa una regla distinta de la demo. El atributo de transporte debe ser coherente al emitir o renovar la misma cookie.

## What Changes

- Interpretar `COOKIE_SECURE` como un booleano de entorno. En producción o sobre HTTPS, emitir `Secure` siempre.
- Aplicar las mismas opciones de transporte al inicio de sesión, al cambio de empresa y a la demo. Conservar la duración y los atributos existentes de cada sesión.

## Capabilities

### Modified Capabilities

- `acceso-y-membresias`: transporte de la cookie de sesión.

## Impact

Validación del entorno y controladores que emiten la cookie. La firma, revocación, selección de empresa y autorización mantienen sus contratos.
