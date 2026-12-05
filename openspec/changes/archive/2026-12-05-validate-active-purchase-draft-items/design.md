## Context

La búsqueda filtra los productos y las variantes activos. La validación actual de partidas comprueba existencia y pertenencia al guardar, y registrar el envío comprueba únicamente el proveedor y el almacén. Una variante puede haberse desactivado desde que la persona abrió el formulario.

## Decisions

- Consultar los productos y las variantes de las partidas por grupo, con bloqueos compartidos adquiridos en el orden producto y variante. Comprobar el estado de ambos registros dentro de la transacción de guardado o envío.
- Mostrar en el detalle la referencia guardada, marcar su condición y ofrecer un mensaje junto al selector cuando la partida necesita revisión. El formulario conserva las cantidades, el costo y las demás partidas hasta que la persona elige cómo corregirlo.
- Mantener la política de recepción de una orden que ya estaba enviada al desactivarse su catálogo.
