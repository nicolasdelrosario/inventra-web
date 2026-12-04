# Design

## Decisiones

- Traducir solo la violación de unicidad de lotes ya existente al error de conflicto del proyecto. La base de datos resuelve los intentos concurrentes y la capa API devuelve el estado correspondiente.
- Mostrar el error de guardado persistente con el componente de campo compartido. Cerrar o cancelar limpia el formulario y el error. Rechazar un guardado conserva los datos editables.
- Asociar etiquetas y mensajes a sus controles. Mostrar producto, variante y almacén al editar, usando los datos que ya entrega la tabla.
