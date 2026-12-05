# Design

Se reutiliza la condición de pertenencia entre producto, variante y almacén en las consultas de posiciones. Stock bajo agrega esas posiciones y conserva el producto con un saldo de cero cuando no hay filas válidas. La condición de actividad solo se aplica al producto evaluado para la alerta, por lo que una variante o un almacén inactivos todavía pueden aportar existencias físicas.

El reporte identifica la cantidad física y el mínimo global. En móvil, el SKU aparece debajo del producto y la fila conserva la comparación de ambos valores. El CSV mantiene sus columnas. La vista de stock que abre el enlace por producto muestra sus posiciones válidas con los mismos filtros, orden y paginación.
