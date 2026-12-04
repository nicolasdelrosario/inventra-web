## Context

React controla el envío del formulario y llama al endpoint POST existente. El navegador puede interactuar con el HTML antes de que React registre los manejadores del formulario.

## Decisions

- Declarar POST en el HTML y deshabilitar el botón hasta que React termine la hidratación. El formulario sigue usando el endpoint actual cuando está listo.
- Mostrar errores con `FieldError` a partir de la mutación existente y manejar su rechazo dentro del formulario.
