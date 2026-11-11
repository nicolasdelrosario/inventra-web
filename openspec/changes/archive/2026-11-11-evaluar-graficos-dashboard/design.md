## Contexto

El dashboard presenta conteos de inventario y alertas. Se acuerdan dos gráficos operativos; no se introduce librería de charts.

## Decisiones de diseño

- Actividad: sumas de `movement_items.quantity` por fecha UTC de `movements.createdAt`, últimos siete días inclusive, series de `entry` y `exit`; transferencias excluidas para evitar doble conteo operativo.
- Almacenes: contar variantes distintas cuya cantidad agregada en el almacén sea positiva; no sumar cantidades de unidades de medida diferentes.
- Renderizar barras SVG sencillas en servidor/cliente sin dependencia externa, junto a tablas HTML con los mismos datos como alternativa accesible. Sin filtro interactivo ni auto-refresh; los datos se actualizan al recargar dashboard.
- Ocultar cada bloque por separado según `READ_MOVEMENT` y `READ_STOCK`/`READ_WAREHOUSE`, siempre limitando consultas por `companyId`.
- Días sin datos muestran cero y estado explicativo; valores de valoración monetaria no se usan para estos dos gráficos.

## Riesgos

Sumar cantidades heterogéneas por almacén sería engañoso; por eso se usa el conteo de variantes con stock. Tablas paralelas mantienen acceso no visual.
