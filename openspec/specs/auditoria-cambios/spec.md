# auditoria-cambios Specification

## Purpose

Proporciona trazabilidad de las mutaciones relevantes del negocio, con acceso protegido y datos sensibles excluidos, complementando sin duplicar el kardex de inventario.

## Requirements

### Requirement: Registro de cambios de negocio
El sistema SHALL registrar para mutaciones de productos, empresas, membresías y movimientos el actor, acción, entidad, valores anterior y posterior y fecha. En operaciones autenticadas, el actor SHALL ser el usuario autenticado; en operaciones automáticas aplicables, SHALL ser un actor de sistema explícito. El sistema SHALL NOT omitir silenciosamente el actor. El registro SHALL compartir la transacción de la mutación para evitar un cambio comprometido sin su evento de auditoría.

#### Scenario: Cambio de producto
- **WHEN** un usuario autorizado modifica un producto
- **THEN** el sistema SHALL guardar actor, acción, entidad, valores anterior y posterior y fecha en la misma transacción

#### Scenario: Actor en operación autenticada
- **WHEN** un usuario autenticado realiza una mutación cubierta
- **THEN** el evento SHALL identificar a ese usuario como actor y SHALL NOT dejar el actor vacío ni sustituirlo por un valor genérico

#### Scenario: Actor en operación automática
- **WHEN** una operación automática cubierta realiza una mutación sin usuario autenticado
- **THEN** el evento SHALL identificar explícitamente un actor de sistema y SHALL NOT omitir el actor

#### Scenario: Fallo al registrar auditoría
- **WHEN** no se puede persistir el evento de auditoría de una mutación cubierta
- **THEN** el sistema SHALL revertir la mutación asociada

#### Scenario: No duplicar kardex
- **WHEN** una operación de inventario genera movimiento y entradas de kardex
- **THEN** la auditoría SHALL registrar el cambio de negocio sin crear un segundo movimiento ni duplicar sus filas de kardex

### Requirement: Protección y minimización de auditoría
El sistema SHALL permitir la lectura únicamente a administradores autorizados, filtrar consultas por empresa y excluir de persistencia y respuestas todos los secretos y valores sensibles, incluso cuando estén anidados o presentados en campos no reconocidos.
Para actualizaciones de empresas y productos, el sistema SHALL registrar únicamente `changedFields` como nombres de campos textuales de una lista fija por entidad, calculados en servidor comparando los valores persistidos anterior y posterior; SHALL omitir valores textuales y SHALL NOT reportar un campo cuyo valor no cambió. La redacción SHALL filtrar esos nombres por la lista fija de entidad tanto al escribir como al leer.

#### Scenario: Consultar auditoría de otra empresa
- **WHEN** un usuario intenta consultar eventos pertenecientes a una empresa ajena
- **THEN** el servidor SHALL denegar la operación sin revelar los eventos

#### Scenario: Mutación con datos sensibles
- **WHEN** una mutación incluye secretos o valores sensibles en campos conocidos, desconocidos o anidados
- **THEN** el evento persistido y cualquier respuesta SHALL omitir dichos valores sin depender del nombre o nivel del campo

#### Scenario: Cambio de campo textual
- **WHEN** se modifica el nombre u otro campo textual permitido de una empresa o producto
- **THEN** persistencia y respuesta SHALL identificar únicamente el nombre del campo cambiado, sin valor, hash ni longitud

#### Scenario: Valor textual reenviado sin cambios
- **WHEN** el valor textual enviado coincide con el valor persistido
- **THEN** `changedFields` SHALL omitir ese campo

#### Scenario: Lectura por usuario no administrador
- **WHEN** un usuario que no es administrador solicita eventos de auditoría
- **THEN** el servidor SHALL denegar la operación sin revelar eventos

### Requirement: Retención de auditoría sin política implícita
El sistema SHALL conservar registros de auditoría sin aplicar una política temporal de purga hasta que se defina y apruebe una política de retención.

#### Scenario: Retención no definida
- **WHEN** se consulta un evento existente sin política de retención aprobada
- **THEN** el sistema SHALL mantenerlo disponible conforme a permisos y aislamiento, sin purga arbitraria

### Requirement: Consulta operativa de la bitácora
La bitácora SHALL permitir combinar filtros de entidad, acción e identificador exacto del registro. La consulta SHALL aplicar esos filtros dentro de la empresa activa antes de paginar.

#### Scenario: Avanzar y retroceder con filtros activos
- **WHEN** un administrador navega por páginas con filtros activos
- **THEN** la bitácora SHALL conservar los filtros y el orden por fecha e identificador, sin omitir ni duplicar eventos con la misma fecha.

#### Scenario: Cursor o filtro inválido
- **WHEN** el enlace contiene un cursor o filtro que no se puede validar
- **THEN** la pantalla SHALL indicar el problema y ofrecer una forma de retomar la consulta.

### Requirement: Detalle legible y navegación desde auditoría
La pantalla SHALL mostrar los eventos y sus valores redactados con etiquetas legibles en español. El listado SHALL adaptarse a pantallas estrechas y los detalles SHALL poder abrirse con teclado.

#### Scenario: Producto o movimiento vigente
- **WHEN** el registro asociado existe en la empresa activa y la persona puede consultarlo
- **THEN** la bitácora SHALL ofrecer el enlace a su detalle.

#### Scenario: Registro histórico sin acceso a detalle
- **WHEN** el registro asociado fue eliminado, pertenece a otra empresa o carece de una pantalla de detalle accesible
- **THEN** la bitácora SHALL conservar visible el evento redactado sin ofrecer un enlace a ese registro.
