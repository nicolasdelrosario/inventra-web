## Context

El alta copia el SKU y los precios del producto a «Estándar». Las variantes tienen un formulario propio y pueden tener valores distintos. El catálogo existente no registra el origen de cada valor.

## Decisions

- Al editar un producto que sigue en modo simple, identificar la única variante por su nombre «Estándar» y la ausencia de opciones. Comparar cada campo contra el producto anterior. Un valor coincidente se actualiza y un valor distinto se conserva.
- Leer la variante bajo bloqueo dentro de la transacción que edita el producto. Reutilizar el conflicto habitual si el nuevo SKU ya existe en otra variante de la empresa.
- Refrescar las consultas de variantes tras el guardado. La explicación del formulario indica dónde revisar los valores diferentes, incluidos los guardados antes de este cambio.
