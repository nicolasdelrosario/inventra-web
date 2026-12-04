## Context

Los listados consultan PostgreSQL en el servidor. Las excepciones de esas consultas necesitan un estado de página recuperable.

## Decisions

- Reutilizar la misma interfaz de recuperación en el límite general y en el del espacio de trabajo. El límite interior permite conservar la navegación cuando la cabecera y la barra lateral ya cargaron.
- Reintentar con una nueva solicitud de la ruta y volver a renderizar el contenido. Usar la dirección actual para conservar parámetros y filtros.
- Anunciar un mensaje breve con una acción principal en la superficie plana del sistema de diseño.
