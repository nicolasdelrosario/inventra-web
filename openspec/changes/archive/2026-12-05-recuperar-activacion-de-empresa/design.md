## Context

El servidor crea la empresa y la membresía en una transacción. Una petición posterior activa el espacio de trabajo y actualiza la sesión.

## Decisions

- Usar la mutación de creación para guardar y la mutación del selector para activar. Cuando finaliza el alta, la interfaz presenta el nombre de la empresa y anuncia el resultado de la activación.
- Mantener el foco en la acción al reintentar. El selector queda disponible como vía de recuperación.
- Validar la sesión y consultar en el servidor las membresías activas al abrir el alta. Si existe alguna, continuar en el selector autorizado. El alta deja de aparecer en el mapa público.

## Risks / Trade-offs

- La creación y la activación se confirman por separado. Tras una recarga, la recuperación se basa en las membresías existentes de la cuenta.
