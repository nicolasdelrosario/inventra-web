## Why

Las tablas anchas de los listados se desplazan horizontalmente, pero la zona de desplazamiento no tiene una parada de foco propia ni una indicación visible. Los reportes tienen esa parada incluso cuando caben todas las columnas.

## What Changes

- Añadir un aviso de desplazamiento y una región con nombre y foco visible cuando una tabla desborda.
- Permitir recorrer la tabla con las flechas del teclado desde la región.
- Actualizar la indicación y el acceso por Tab cuando cambie el ancho o la visibilidad de columnas.
- Aplicar el patrón compartido a los listados operativos y a las tablas de reportes.

## Capabilities

### New Capabilities

### Modified Capabilities

- `filtros-y-exportacion` documenta el acceso a las columnas de las tablas anchas.

## Impact

Afecta al componente de tabla, sus listados y la presentación de reportes. El ajuste se aplica al contenedor de la tabla, que sigue usando encabezados y celdas HTML.
