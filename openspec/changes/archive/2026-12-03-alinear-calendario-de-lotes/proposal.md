## Why

El día guardado por el formulario de lotes se compara con la medianoche de Lima como si fuera un instante. Un lote que vence hoy puede quedar fuera del saldo utilizable y el día mostrado puede variar con la zona horaria del navegador.

## What Changes

- Usar el día civil de Lima para decidir si un lote está vigente y cuándo aparece una alerta de vencimiento.
- Usar la fecha registrada para mostrar el vencimiento y resolver el orden FEFO. Los lotes con la misma fecha se desempatarán por antigüedad.
- Verificar que un lote guardado con la fecha de hoy se incluya en el saldo transferible y en las salidas automáticas, que el cambio de día ocurra a medianoche de Lima y que el día 30 se incluya en las alertas.

## Capabilities

### Modified Capabilities

- `ciclo-lotes` define la fecha de calendario para la disponibilidad, el desempate de FEFO y la presentación de fechas.
- `alertas-inventario` precisa el día civil de referencia para el vencimiento.

## Impact

El cambio abarca lotes, movimientos, saldo transferible y las superficies que muestran alertas. El esquema, las fechas almacenadas y los contratos de API quedan fuera del alcance.
