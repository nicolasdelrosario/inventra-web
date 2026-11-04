## Contexto

`dashboard-y-reportes` condiciona la exportación a capacidades aprobadas y requiere que coincida con el reporte filtrado. La capacidad y sus límites no están decididos aquí.

## Decisiones de diseño

- No añadir formatos admitidos ni asumir librerías, límites o mecanismos de entrega.
- Antes de una aprobación, decidir límites, renderizado, campos/columnas, fechas, descargas, expiración, autorización y aislamiento tenant.
- Revisar expresamente las specs principales antes de cualquier implementación; conservar filtros, filas y semántica existentes.

## Riesgos

Exportaciones grandes o mal aisladas pueden degradar servicio o divulgar datos; esta propuesta no habilita generación alguna.
