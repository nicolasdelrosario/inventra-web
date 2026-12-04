## Why

Un filtro de lote toma la medianoche del navegador como límite. Esto puede excluir un lote cuya fecha registrada coincide con el día visible en el filtro, también al exportar.

## What Changes

- Aplicar los días de fabricación y vencimiento en UTC en todos los modos de filtros de lotes y en el CSV filtrado.
- Incluir el día final completo y mantener el día seleccionado al abrir un enlace desde otra zona horaria.
- Mostrar la fecha de creación de la tabla en la zona de Lima para mantenerla estable entre servidor y navegador.

## Capabilities

### Modified Capabilities

- `ciclo-lotes` precisa la comparación por fecha registrada en listados y exportación.

## Impact

El cambio abarca los filtros de fabricación y vencimiento y la presentación de la fecha de creación. El almacenamiento, los permisos y los filtros de otras columnas quedan fuera del alcance.
