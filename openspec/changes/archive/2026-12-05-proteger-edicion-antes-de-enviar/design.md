## Context

El detalle muestra la versión guardada y un formulario editable. La API ya comprueba la revisión cuando registra un envío o una cancelación.

## Decisions

- Comparar los campos del editor con el borrador que devolvió el servidor. Comparar las partidas por producto, variante, cantidad y costo en céntimos, con su multiplicidad.
- Habilitar la transición cuando el formulario coincida con la revisión visible. Mantener bloqueadas las acciones mientras el detalle incorpora la revisión recién guardada.
- Restaurar los datos guardados al elegir «Descartar cambios». Mantener el aviso de revisión obsoleta y la consulta de la versión guardada en otra pestaña.

## Risks / Trade-offs

- Un cambio desde otra pestaña todavía puede ocurrir con la confirmación abierta. El servidor comprueba la revisión bajo bloqueo antes de aplicar la transición.
