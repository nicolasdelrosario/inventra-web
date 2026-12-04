## Context

La hoja combina los valores de cada opción para proponer nombres y SKU. El servicio actual valida la empresa y toma un bloqueo de producto para cada validación de una variante antes de escribir la tanda.

## Decisions

- Compartir el límite entre vista previa y validación de la solicitud. Contar las combinaciones antes de construir sus filas y explicar el estado cuando no existe una vista previa válida.
- Bloquear el producto una vez, cargar los valores referenciados juntos y comprobar que cada variante usa opciones distintas. Conservar la transacción y la identificación del SKU en conflicto.
- Etiquetar los campos de SKU con el nombre de su variante y mostrar el motivo de rechazo junto a los valores editables para facilitar el reintento.
