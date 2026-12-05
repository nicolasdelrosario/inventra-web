## ADDED Requirements

### Requirement: Numeración de órdenes por empresa

El servidor SHALL asignar a las órdenes nuevas un número `PO-` seguido de un correlativo por empresa con un mínimo de seis dígitos. La asignación MUST ser atómica con la creación de la orden. El listado y el detalle SHALL presentar el número persistido y el buscador SHALL aceptar el número completo o abreviado con el prefijo `PO`.

#### Scenario: Crear órdenes simultáneas

- **WHEN** se confirman varias creaciones concurrentes en una empresa
- **THEN** cada orden MUST recibir un número consecutivo y distinto. Cada empresa SHALL tener su propia secuencia.

#### Scenario: Fallo al guardar y cancelación posterior

- **WHEN** falla la transacción de creación o se cancela una orden ya persistida
- **THEN** la transacción fallida MUST revertir el incremento. Una orden ya persistida SHALL conservar su número y una nueva orden MUST recibir el correlativo siguiente.

#### Scenario: Buscar una orden histórica o abreviada

- **WHEN** se consulta el número de una orden anterior o se busca una orden nueva por un número como `PO-12` o `PO 12`
- **THEN** el sistema SHALL permitir localizar la orden por su número original o por su forma abreviada, según corresponda. Los movimientos de recepción históricos SHALL seguir vinculados a su orden.

#### Scenario: Crear tras incorporar órdenes existentes

- **WHEN** se habilita la numeración en una empresa con referencias numéricas anteriores bajo el prefijo `PO-`
- **THEN** el primer correlativo SHALL ser mayor que los números existentes de ese formato.
