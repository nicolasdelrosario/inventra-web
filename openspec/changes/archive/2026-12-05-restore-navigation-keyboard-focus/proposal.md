## Why

La navegación colapsada en escritorio queda fuera de la vista, pero sus enlaces pueden recibir foco. Al cerrar la navegación móvil con teclado, se pierde la referencia al botón que la abrió. Algunos controles compartidos se anuncian en inglés o carecen de un nombre.

## What Changes

- Comunicar el estado expandido o contraído de la navegación y limitar el recorrido a controles disponibles.
- Recuperar el foco del disparador al cerrar el panel móvil o al contraer la navegación desde dentro de ella.
- Usar nombres accesibles en español para los controles compartidos de cierre, selección y orientación, e identificar el registro en los menús de fila.

## Capabilities

### New Capabilities

### Modified Capabilities

- `navegacion-sidebar` define el recorrido y el retorno del foco.
- `experiencia-global` define los nombres de los controles compartidos.

## Impact

El cambio alcanza la navegación del espacio de trabajo y los componentes reutilizados de diálogos, hojas de formulario y barras de selección.
