# Proposal

## Why

Un fallo al guardar el perfil se comunica mediante un aviso temporal. Al editar desde una pantalla estrecha resulta difícil relacionar el fallo con los datos que aún faltan por guardar.

## What Changes

- Mostrar el error de guardado junto a la acción, conservar los datos y permitir corregirlos o reintentar.
- Asociar cada error de validación con su campo.
- Presentar los datos de cuenta de la demo en modo de lectura.

## Capabilities

### Modified Capabilities

- `flujos-cuenta-navegacion` cubre la edición recuperable del perfil y su presentación en la demo.

## Impact

Página «Mi cuenta», formulario de perfil y verificación en navegador. El endpoint conserva las reglas de autorización y los campos admitidos.
