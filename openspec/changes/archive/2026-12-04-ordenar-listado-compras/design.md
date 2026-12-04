## Context

La página de órdenes sirve para retomar compras existentes y para iniciar borradores. La consulta de alta trae catálogos de proveedor, almacén y variantes que solo se usan en el formulario.

## Decisions

- Mostrar una lista paginada con número, proveedor, estado y fecha. Ordenar por fecha de creación e identificador para mantener un orden estable.
- Leer el texto de búsqueda, el estado y la página de la URL. Usar una búsqueda literal y conservar los filtros al navegar entre páginas.
- Abrir la nueva orden en una ruta autorizada que carga los catálogos bajo demanda y reutiliza el formulario actual.
