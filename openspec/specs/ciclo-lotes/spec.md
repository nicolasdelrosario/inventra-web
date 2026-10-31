# Ciclo de lotes Specification

## Purpose

Esta capacidad establece el ciclo de vida de lotes por producto, variante y almacén, conectando cada saldo con operaciones de inventario sin perder la trazabilidad histórica.

## Requirements

### Requirement: Lote válido por ámbito y producto
El sistema MUST asegurar que un lote usado en una operación corresponde al mismo tenant, producto, variante y almacén de esa operación. Para productos configurados con lotes, toda operación que afecte existencias MUST identificar lote explícitamente; el sistema MUST NOT seleccionar un lote automáticamente.

#### Scenario: Movimiento de producto con lotes sin lote
- **WHEN** se intenta ingresar, retirar o transferir existencias de un producto `hasLots` sin lote identificado
- **THEN** el sistema MUST rechazar la operación sin cambiar stock ni kardex

#### Scenario: Lote de otro almacén
- **WHEN** un ingreso usa un lote cuya ubicación no coincide con el almacén destino, o una salida/transferencia usa un lote cuya ubicación no coincide con el almacén origen
- **THEN** el sistema MUST rechazarla sin cambiar saldos ni referencias

#### Scenario: Lote ajeno al tenant o producto
- **WHEN** se presenta un lote de otra empresa, producto o variante
- **THEN** el sistema MUST rechazar la solicitud sin exponer datos ajenos

#### Scenario: Ajuste directo de stock para producto con lotes
- **WHEN** se solicita ajustar o transferir directamente stock de un producto `hasLots` sin una operación de movimiento con lote
- **THEN** el sistema MUST rechazar la operación y MUST NOT modificar stock ni saldo de lote

### Requirement: Cantidad de lote consistente con stock
El saldo de cada lote MUST cambiar atómicamente con el stock del mismo producto, variante y almacén. Una transferencia MUST conservar el número de lote en una fila independiente por almacén y trasladar exactamente la cantidad solicitada al destino, sin duplicar saldo; los registros de kardex MUST enlazar ambas filas al mismo movimiento e ítem.

#### Scenario: Transferencia de lote
- **WHEN** se transfiere una cantidad válida desde un lote en el almacén de origen
- **THEN** el sistema MUST reducir ese saldo y reflejar igual cantidad disponible para ese lote en destino, junto con la trazabilidad de ambas ubicaciones

#### Scenario: Salida supera saldo del lote
- **WHEN** una salida supera el saldo disponible del lote identificado
- **THEN** el sistema MUST rechazar la operación y preservar stock, saldo del lote e historial

### Requirement: Alta y conservación de lotes
La creación de metadatos de lote MUST NOT crear stock por sí sola y MUST inicializar sus cantidades en cero. `initialQuantity` MUST registrar la cantidad de la primera entrada de inventario real de esa fila de lote, sin poder ser provista por el cliente ni editada manualmente. El sistema MUST impedir borrar lotes con saldo o referenciados por historial y MUST impedir editar su saldo fuera de operaciones registradas. Datos descriptivos podrán actualizarse sin alterar cantidades ni referencias históricas.

#### Scenario: Alta sin entrada
- **WHEN** se crea un lote sin una entrada de inventario asociada
- **THEN** el sistema MUST dejar el stock sin cambios y no atribuir saldo inicial al lote

#### Scenario: Borrar lote con saldo o referencias
- **WHEN** se solicita borrar un lote con saldo o presente en movimientos/historial
- **THEN** el sistema MUST denegar el borrado y conservar todas las referencias

#### Scenario: Actualizar metadatos
- **WHEN** se actualizan número o fechas de un lote conservando las reglas de fechas
- **THEN** el sistema MUST preservar el saldo y todas las partidas históricas existentes

### Requirement: Acceso a lotes aislado
El sistema MUST restringir las operaciones sobre lotes a la empresa activa y a roles autorizados en servidor, conforme a `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`.

#### Scenario: Acceso cruzado de empresa
- **WHEN** una persona intenta consultar o mutar un lote de otra empresa
- **THEN** el sistema MUST denegar la operación sin exponer ni cambiar el lote

#### Scenario: Rol sin permiso para administrar lotes
- **WHEN** una persona intenta crear, actualizar o eliminar un lote sin el permiso correspondiente
- **THEN** el servidor MUST denegar la operación sin cambiar el lote ni sus referencias
