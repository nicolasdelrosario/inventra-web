## ADDED Requirements

### Requirement: Rastrear entradas y salidas del resumen

La comparación diaria SHALL sumar las unidades registradas en las mismas filas del reporte de movimientos. Las cifras positivas SHALL enlazar al reporte filtrado por tipo de movimiento y día UTC cuando la persona pueda verlo. La tabla y el CSV SHALL aplicar el filtro de tipo dentro del tenant activo.

#### Scenario: Abrir las entradas o salidas de un día

- **WHEN** una persona autorizada activa una cifra de entrada o salida
- **THEN** el formulario y el resultado SHALL usar ese tipo y el día UTC como ambos extremos del rango
- **AND** la suma de las filas que coinciden SHALL ser la cifra del resumen. Las transferencias quedan fuera de esas consultas

#### Scenario: Consultar o exportar por tipo

- **WHEN** una persona elige Entradas, Salidas o Transferencias y aplica, pagina o exporta el reporte
- **THEN** el resultado SHALL conservar el tipo junto al producto, almacén y fechas que se hayan aplicado. El selector solo se envía para Movimientos

#### Scenario: Cantidad cero o destino sin permiso

- **WHEN** la cantidad es cero o el usuario puede leer movimientos pero carece de permiso para ver Reportes
- **THEN** el resumen SHALL mostrar la cifra sin enlace
