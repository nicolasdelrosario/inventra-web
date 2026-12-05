## Why

Cuando un botón de paginación se deshabilita al alcanzar el límite, desaparece el foco del teclado. Esto interrumpe el recorrido de los controles de la tabla.

## What Changes

- Mantener el foco en el botón activado al llegar a una página límite.
- Comunicar que el botón ya no está disponible y mantener los botones inactivos fuera del orden habitual de tabulación.

## Capabilities

### New Capabilities

### Modified Capabilities

- `filtros-y-exportacion` amplía la paginación accesible.

## Impact

El cambio se aplica a los botones del paginador compartido y se verifica en el catálogo. Los paginadores específicos tienen su propio flujo.
