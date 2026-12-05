## Why

La comprobación de permisos de los menús de fila falla cuando el componente recibe un atributo de presentación.

## What Changes

- Comprobar que el menú sigue dentro del control de permisos con o sin atributos en su etiqueta de apertura.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

Afecta a la comprobación de permisos de los listados. El resultado esperado es que la prueba siga fallando si falta el control de permisos y pase cuando el menú solo cambia sus atributos.
