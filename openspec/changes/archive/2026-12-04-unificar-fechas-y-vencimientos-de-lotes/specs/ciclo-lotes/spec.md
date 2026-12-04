# Spec Delta

## MODIFIED Requirements

### Requirement: Fecha de calendario de un lote

El sistema MUST interpretar las fechas de lote como el día UTC del valor guardado. El saldo transferible y la asignación automática MUST incluir un lote con vencimiento en la fecha actual de `America/Lima` hasta que comience el día siguiente. La selección automática MUST aplicar FEFO por fecha y resolver empates por `createdAt,id`. El formulario, la tabla de lotes y las alertas MUST mostrar el día registrado independientemente de la zona horaria del navegador o servidor.

#### Scenario: Saldo vigente hasta el fin del día

- **WHEN** la fecha guardada de un lote con saldo coincide con la fecha actual en Lima
- **THEN** su saldo es elegible para el cálculo de saldo transferible y la asignación automática en su empresa, producto, variante y almacén hasta la medianoche de Lima

#### Scenario: Dos lotes con horas guardadas distintas

- **WHEN** dos lotes elegibles vencen en la misma fecha de calendario con distintas horas guardadas
- **THEN** el sistema asigna primero el lote más antiguo y usa el identificador como último desempate

#### Scenario: Presentación desde distintas zonas horarias

- **WHEN** una persona abre la tabla de lotes o una alerta desde una zona horaria distinta a la del servidor
- **THEN** ve el mismo día que se guardó desde el formulario

#### Scenario: Fabricación y vencimiento el mismo día

- **WHEN** el vencimiento y la fabricación corresponden al mismo día UTC, aunque sus horas sean distintas
- **THEN** el formulario y el servidor SHALL admitir la combinación. Un vencimiento en un día UTC anterior a la fabricación SHALL rechazarse junto al campo correspondiente

## ADDED Requirements

### Requirement: Vencimiento visible al seleccionar lotes

Las opciones de lote para movimientos y recepciones SHALL mostrar la fecha de vencimiento registrada si existe e indicar si el lote está vencido en Lima. La fecha y el estado de la selección SHALL permanecer visibles junto al control. La consulta MUST respetar la empresa y la posición autorizadas.

#### Scenario: Elegir un lote que vence hoy

- **WHEN** un lote vence en el día actual de Lima y se ofrece como opción
- **THEN** el selector SHALL mostrar la fecha como vigente durante ese día

#### Scenario: Seleccionar un lote vencido en una recepción

- **WHEN** una persona elige explícitamente un lote vencido en el almacén de la orden
- **THEN** el formulario SHALL mostrar su fecha y estado junto al campo y permitir registrar la recepción según sus reglas vigentes
