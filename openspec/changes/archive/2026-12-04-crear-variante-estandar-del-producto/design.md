## Context

Cada posición de inventario y cada partida de compra usa un identificador real de variante. El alta de producto ya cuenta con una transacción, validación de SKU y asientos de auditoría.

## Decisions

- Insertar una variante convencional dentro de esa transacción para altas sin variantes comerciales. La variante hereda los identificadores de la empresa y del producto y los importes ya validados.
- Verificar en la API los permisos de producto y variante según corresponda. Usar la restricción de unicidad de variantes para serializar el uso del SKU y devolver el conflicto habitual del catálogo.
- Los importes y el SKU se copian en el alta. Producto y variante se siguen administrando en sus formularios respectivos.
- En movimientos, enlazar a la sección de variantes del producto en otra pestaña y ofrecer una actualización de opciones para continuar en el mismo borrador.
