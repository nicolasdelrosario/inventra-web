# Design

## Context

El listado ya obtiene los miembros activos autorizados de la empresa. El almacén conserva el identificador del responsable cuando termina su membresía o se desactiva su cuenta.

## Goals

Validar los datos en el navegador y el servidor. Conservar la asignación anterior durante ediciones independientes y exigir una membresía y una cuenta vigentes para una asignación nueva.

## Decisions

- La edición compara el responsable propuesto con la asignación guardada bajo bloqueo de la fila del almacén. Un valor omitido mantiene la asignación y `null` la retira.
- Las hojas reutilizan la lista de miembros del listado. Una asignación fuera de esa lista se identifica como «Responsable no disponible», sin mostrar datos personales.
- Cada edición tiene un formulario asociado a la fila seleccionada. El formulario sigue el patrón de proveedores para etiquetas, foco de validación, desplazamiento y acciones visibles.

## Risks / Trade-offs

Un miembro puede desactivarse después de abrir la página. Al guardar una asignación nueva el servidor vuelve a verificarla, y el listado actualizado permite reconocer asignaciones anteriores que ya no están disponibles.
