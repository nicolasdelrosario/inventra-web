## Context

La página comprueba el producto y el almacén al cargar las opciones y vuelve a comprobarlos antes de leer las filas. La descarga también consulta esas referencias dos veces. Las lecturas independientes pueden observar una eliminación confirmada entre ambas.

## Decisions

- Cargar opciones, referencias y filas de la página en una transacción de lectura repetible y solo lectura. Reutilizar las opciones de producto para validar la selección.
- Validar las referencias de la descarga y leer sus filas en una sola transacción de lectura repetible cuando haya un producto o almacén. Una descarga sin esas referencias ejecuta su consulta de filas directamente.
- Conservar los filtros de empresa, el orden, el máximo de filas y la forma de recuperación cuando la referencia está ausente. Las lecturas posteriores vuelven a consultar los datos confirmados.
- Usar el estado de la descarga para indicar cómo corregir los filtros ante una respuesta HTTP 400. La corrección usa los controles actuales del reporte.

## Trade-offs

La página usa una conexión durante la carga de sus opciones y resultados. Las transacciones agrupan únicamente las lecturas de la respuesta y terminan antes de generar el HTML o el CSV.
