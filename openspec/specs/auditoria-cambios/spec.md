# auditoria-cambios Specification

## Purpose

Proporciona trazabilidad de las mutaciones relevantes del negocio, con acceso protegido y datos sensibles excluidos, complementando sin duplicar el kardex de inventario.

## Requirements

### Requirement: Registro de cambios de negocio

El sistema SHALL registrar para mutaciones de productos, empresas, membresías, movimientos y reservas de stock el actor, acción, entidad, valores anterior y posterior y fecha. En operaciones autenticadas, el actor SHALL ser el usuario autenticado. En operaciones automáticas aplicables, SHALL ser un actor de sistema explícito. El registro SHALL compartir la transacción de la mutación para evitar un cambio comprometido sin su evento de auditoría.

#### Scenario: Cambio de producto

- **WHEN** un usuario autorizado modifica un producto
- **THEN** el sistema SHALL guardar actor, acción, entidad, valores anterior y posterior y fecha en la misma transacción

#### Scenario: Actor en operación autenticada

- **WHEN** un usuario autenticado realiza una mutación cubierta
- **THEN** el evento SHALL identificar a ese usuario como actor y SHALL NOT dejar el actor vacío ni sustituirlo por un valor genérico

#### Scenario: Actor en operación automática

- **WHEN** una mutación cubierta se realiza sin usuario autenticado
- **THEN** el evento SHALL identificar explícitamente un actor de sistema y SHALL NOT omitir el actor

#### Scenario: Fallo al registrar auditoría

- **WHEN** no se puede persistir el evento de auditoría de una mutación cubierta
- **THEN** el sistema SHALL revertir la mutación asociada

#### Scenario: No duplicar kardex

- **WHEN** una operación de inventario genera movimiento y entradas de kardex
- **THEN** la auditoría SHALL registrar el cambio de negocio sin crear un segundo movimiento ni duplicar sus filas de kardex

#### Scenario: Cambio efectivo de reserva de stock

- **WHEN** un ajuste cambia la cantidad reservada, con o sin cambio de la cantidad física
- **THEN** la bitácora SHALL mostrar la reserva anterior y posterior, el actor y la posición. SHALL permitir abrir un listado limitado a la posición exacta si sigue disponible para el rol. Un ajuste sin cambio de reserva no genera este evento.

#### Scenario: Ampliar la lista de entidades admitidas

- **WHEN** se prepara una base de datos con eventos de auditoría existentes para registrar reservas
- **THEN** la migración MUST conservar los registros de auditoría y permitir la entidad `stock` junto con los valores admitidos previamente.

### Requirement: Protección y minimización de auditoría
El sistema SHALL permitir la lectura únicamente a administradores autorizados, filtrar consultas por empresa y excluir de persistencia y respuestas todos los secretos y valores sensibles, incluso cuando estén anidados o presentados en campos no reconocidos.

#### Scenario: Consultar auditoría de otra empresa
- **WHEN** un usuario intenta consultar eventos pertenecientes a una empresa ajena
- **THEN** el servidor SHALL denegar la operación sin revelar los eventos

#### Scenario: Mutación con datos sensibles
- **WHEN** una mutación incluye secretos o valores sensibles en campos conocidos, desconocidos o anidados
- **THEN** el evento persistido y cualquier respuesta SHALL omitir dichos valores sin depender del nombre o nivel del campo

#### Scenario: Cambio de campo textual
- **WHEN** se modifica el nombre u otro campo textual permitido de una empresa o producto
- **THEN** el servidor SHALL calcular `changedFields` comparando los valores persistidos anterior y posterior
- **AND** la auditoría SHALL filtrar los nombres por la lista fija de cada entidad tanto al guardar como al leer y conservar solo los nombres de campos modificados, sin valor, hash ni longitud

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
La bitácora SHALL combinar filtros de entidad, acción, identificador exacto del registro y fechas opcionales. La consulta SHALL aplicar esos filtros dentro de la empresa activa antes de paginar.

#### Scenario: Avanzar y retroceder con filtros activos
- **WHEN** un administrador navega por páginas con filtros activos
- **THEN** la bitácora SHALL conservar los filtros y el orden por fecha e identificador, sin omitir ni duplicar eventos con la misma fecha.

#### Scenario: Cursor o filtro inválido
- **WHEN** el enlace contiene un cursor o filtro que no se puede validar
- **THEN** la pantalla SHALL indicar el problema y ofrecer una forma de retomar la consulta.

#### Scenario: Filtrar por días del calendario de Lima
- **WHEN** un administrador indica una fecha inicial, una final o ambas
- **THEN** la consulta SHALL incluir todos los eventos de las fechas indicadas en Lima y combinar el intervalo con los demás filtros de la empresa activa.

#### Scenario: Intervalo inválido
- **WHEN** una fecha no es válida o la fecha final precede a la inicial
- **THEN** el formulario SHALL señalar el error, conservar los controles válidos y esperar una consulta válida para mostrar eventos.

### Requirement: Detalle legible y navegación desde auditoría
La pantalla SHALL mostrar los eventos y sus valores redactados con etiquetas legibles en español. El listado SHALL adaptarse a pantallas estrechas y los detalles SHALL poder abrirse con teclado.

#### Scenario: Producto o movimiento vigente
- **WHEN** el registro asociado existe en la empresa activa y la persona puede consultarlo
- **THEN** la bitácora SHALL ofrecer el enlace a su detalle.

#### Scenario: Registro histórico sin acceso a detalle
- **WHEN** el registro asociado fue eliminado, pertenece a otra empresa o carece de una pantalla de detalle accesible
- **THEN** la bitácora SHALL conservar visible el evento redactado sin ofrecer un enlace a ese registro.

### Requirement: Comparación de actualizaciones auditadas

Cuando una actualización tiene instantáneas anterior y posterior, los detalles SHALL presentar juntos los valores redactados que cambiaron y ofrecer acceso a ambas instantáneas completas. Los campos textuales conservan únicamente las etiquetas de cambios aprobadas.

#### Scenario: Comparar cantidades y asociaciones

- **WHEN** una persona abre el detalle de una actualización con valores modificados
- **THEN** puede leer los valores anterior y posterior de cada cambio a 320 px. La comparación SHALL distinguir una ausencia de un valor nulo y omitir listas de identificadores cuyo único cambio sea el orden

#### Scenario: Consulta de una sola instantánea

- **WHEN** el evento solo tiene una instantánea redactada
- **THEN** el detalle SHALL mantener sus valores consultables y su identificación histórica

### Requirement: Acceso directo al historial de un registro

Desde un evento, el usuario SHALL poder abrir la consulta filtrada por entidad e identificador exacto, incluidos registros eliminados. La consulta SHALL limitarse a la empresa activa con permiso de auditoría.

#### Scenario: Cambios del mismo registro

- **WHEN** se activa el enlace de historial desde un evento
- **THEN** el listado SHALL consultar todas las acciones de todas las fechas del registro seleccionado. Cuando ese historial ya está abierto, el enlace se omite.

#### Scenario: Identificador inválido junto a filtros válidos

- **WHEN** la consulta tiene un identificador inválido y opciones válidas de entidad o acción
- **THEN** los filtros SHALL seguir editables con sus valores y señalar el error de identificador. La bitácora SHALL esperar una consulta válida antes de mostrar eventos.
