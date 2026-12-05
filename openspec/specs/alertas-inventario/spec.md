# Alertas de inventario Specification

## Purpose

Hace visibles a cada empresa las condiciones de stock y vencimiento de lotes que requieren atención, mediante alertas y notificaciones internas deduplicadas.

## Requirements

### Requirement: Detección de condiciones de inventario

El sistema SHALL identificar stock bajo cuando la suma de `stock.quantity` del producto entre todas sus variantes y almacenes de la empresa sea menor que `products.minStock`. SHALL identificar lotes con existencias positivas como vencidos si su fecha es anterior al día actual o como próximos a vencer si su fecha está entre hoy y los próximos 30 días, inclusive. Los datos SHALL estar aislados por empresa.

#### Scenario: Stock bajo en su empresa

- **WHEN** una consulta detecta que el stock agregado de un producto es menor que `products.minStock`
- **THEN** el sistema SHALL mostrar la condición solo a usuarios autorizados de esa empresa

#### Scenario: Lote vencido o próximo a vencer

- **WHEN** un lote de la empresa venció antes de hoy o vencerá entre hoy y los próximos 30 días inclusive
- **THEN** el sistema SHALL mostrar una alerta asociada al producto, lote y almacén correspondientes

#### Scenario: Aislamiento entre empresas

- **WHEN** una empresa consulta alertas mientras existe una condición en otra empresa
- **THEN** el sistema SHALL excluir la alerta y todos sus datos de la respuesta

#### Scenario: Usuario sin permiso de alertas

- **WHEN** un usuario sin permiso de lectura de alertas consulta condiciones de inventario
- **THEN** el servidor SHALL denegar la operación sin exponer sus detalles

### Requirement: Notificaciones internas de alertas

El sistema SHALL ofrecer notificaciones internas sin enviar mensajes externos y guardar la lectura por usuario. El recálculo SHALL actualizar, resolver o reactivar alertas de forma idempotente, con un máximo de una alerta activa por condición y empresa. SHALL conservar las lecturas mientras una alerta siga activa y reiniciarlas al reactivarla. El servicio SHALL mantener el aislamiento entre empresas.

#### Scenario: Marcar como leída

- **WHEN** un usuario autorizado marca una notificación de su empresa como leída
- **THEN** el sistema SHALL persistir la lectura solo para ese usuario, sin alterar el inventario

#### Scenario: Recálculo idempotente

- **WHEN** se recalcula una condición que ya tiene una alerta activa
- **THEN** el sistema SHALL conservar una sola alerta activa para esa condición

#### Scenario: Reaparece condición resuelta

- **WHEN** una condición previamente resuelta vuelve a estar presente
- **THEN** el sistema SHALL reactivar la condición y reiniciar los estados de lectura personal, de modo que cada usuario vuelva a verla como no leída

#### Scenario: Reconciliación repetida

- **WHEN** se reconcilia más de una vez el mismo conjunto de condiciones
- **THEN** el sistema SHALL producir el mismo conjunto de alertas activas, sin duplicados ni cambios espurios de lectura personal

#### Scenario: Lectura aislada por usuario

- **WHEN** dos usuarios del mismo tenant consultan una alerta y solo uno la marca como leída
- **THEN** el sistema SHALL mostrar el estado leído únicamente a ese usuario

#### Scenario: Aislamiento entre tenants

- **WHEN** se reconcilian o consultan alertas en un tenant mientras otro tenant tiene condiciones coincidentes
- **THEN** el sistema SHALL leer y modificar únicamente registros del tenant activo

#### Scenario: Usuario sin acceso a notificación ajena

- **WHEN** un usuario intenta consultar o modificar una notificación de otra empresa
- **THEN** el servidor SHALL denegar la operación sin exponer su contenido

### Requirement: Reconciliación al consultar superficies

El sistema SHALL reconciliar alertas al abrir las superficies de alertas, notificaciones o dashboard. No SHALL requerir un job programado ni un proveedor externo. La reconciliación SHALL procesar el conjunto íntegro de candidatos observados y reducir las consultas por candidato, manteniendo atomicidad y exclusión mutua por empresa durante la reconciliación.

#### Scenario: Recalcular al abrir alertas

- **WHEN** un usuario autorizado abre alertas, notificaciones o dashboard
- **THEN** el sistema SHALL reconciliar las condiciones observadas para su empresa; cambios de inventario concurrentes se reflejarán en la siguiente consulta

#### Scenario: Lecturas concurrentes en una empresa

- **WHEN** varias lecturas del mismo tenant solicitan reconciliación simultáneamente
- **THEN** el sistema SHALL serializar las reconciliaciones de ese tenant y SHALL mantener un resultado íntegro e idempotente

#### Scenario: Volumen reproducible

- **WHEN** se compara la reconciliación con un conjunto determinista documentado de condiciones y tenant
- **THEN** la verificación SHALL informar volumen y número de consultas antes/después, sin afirmar un umbral de duración no medido

#### Scenario: Baja concurrente de un producto o lote con una condición observada

- **WHEN** se retira un producto o lote después de observar su condición y antes de proteger su referencia para escribir el aviso
- **THEN** la reconciliación SHALL omitir la condición retirada y SHALL guardar los avisos restantes de la empresa

### Requirement: Calendario para alertas de vencimiento

El sistema SHALL clasificar las alertas de vencimiento comparando la fecha registrada del lote con el día civil actual de `America/Lima`. La fecha actual y el día 30 siguiente SHALL estar incluidos en la ventana de próximo vencimiento.

#### Scenario: Cambio de fecha en Lima

- **WHEN** un lote con saldo vence el día actual de Lima y el calendario UTC ya indica el día siguiente
- **THEN** la alerta sigue siendo de próximo vencimiento hasta que empiece el siguiente día en Lima

#### Scenario: Límite de 30 días

- **WHEN** la fecha registrada de un lote con saldo está a 30 días calendario del día actual de Lima
- **THEN** el sistema muestra una alerta de próximo vencimiento

### Requirement: Actualización de alertas activas

La reconciliación SHALL conservar la fila y la marca de actualización de una alerta activa cuando sus datos sigan iguales. SHALL actualizar la alerta cuando cambie la condición observada y conservar el estado de lectura por usuario mientras siga activa.

#### Scenario: Reconciliaciones sin cambios

- **WHEN** el servicio reconcilia varias veces un inventario sin cambios que mantiene sus alertas activas
- **THEN** las filas de alertas permanecen intactas y conservan su estado de lectura

#### Scenario: Cambia la cantidad de una condición activa

- **WHEN** el saldo de un producto cambia y sigue por debajo de su mínimo
- **THEN** el servicio actualiza la cantidad de la alerta con su mismo identificador, fecha de activación y estado de lectura

### Requirement: Acceso al lote desde la alerta

El sistema SHALL ofrecer un enlace visible al lote exacto en todas las superficies que muestran alertas de vencimiento. El destino SHALL mantener el permiso de lectura de lotes y el alcance por empresa. La vista filtrada SHALL ofrecer una acción para volver al listado general.

#### Scenario: Número de lote repetido

- **WHEN** una persona autorizada sigue el enlace de una alerta y otra ubicación tiene un lote con el mismo número
- **THEN** la tabla muestra únicamente el lote asociado con la alerta

#### Scenario: Identificador inválido, ausente o ajeno

- **WHEN** se abre un enlace a un lote inexistente, con un identificador inválido o de otra empresa
- **THEN** el listado muestra un estado vacío, omite los datos del lote y ofrece acceso al listado de la empresa activa

#### Scenario: Usuario sin permiso para leer lotes

- **WHEN** un usuario sin permiso de lectura de lotes abre el enlace
- **THEN** el servidor deniega el acceso al listado filtrado

### Requirement: Resumen personal y lectura en conjunto de notificaciones

El sistema SHALL mostrar a los usuarios con acceso a Notificaciones un contador de sus alertas activas sin leer en la empresa actual. SHALL actualizarlo después de reconciliar una superficie de alertas y después de una acción de lectura exitosa. Desde Notificaciones el usuario SHALL poder marcar como leídas todas las alertas de su empresa que estén activas al ejecutar la acción.

#### Scenario: Leer una alerta o confirmar todas

- **WHEN** un usuario autorizado marca como leída una alerta o las confirma todas desde Notificaciones
- **THEN** la lista y el contador SHALL reflejar el nuevo estado de lectura personal sin modificar inventario

#### Scenario: Reconciliación desde una superficie de alertas

- **WHEN** abrir el dashboard, Alertas o Notificaciones produce una nueva alerta o reactiva una condición resuelta
- **THEN** la campana SHALL reflejar las alertas activas sin leer, incluida la condición nueva o reactivada

#### Scenario: Alcance de la lectura colectiva

- **WHEN** el usuario confirma todas las lecturas incluso si ya había leído una parte o repite la acción
- **THEN** el sistema SHALL registrar una sola lectura por alerta activa y usuario, sin afectar a otros usuarios, otras empresas o alertas inactivas

#### Scenario: Acceso a las acciones de Notificaciones

- **WHEN** una persona carece de acceso a Notificaciones
- **THEN** la cabecera SHALL omitir la campana y el servidor SHALL denegar el conteo y la lectura en conjunto

#### Scenario: Consultar el contador con condiciones actualizadas

- **WHEN** una persona autorizada consulta el contador de la cabecera
- **THEN** el servicio SHALL reconciliar las condiciones de su empresa y contar las alertas activas sin leer del usuario dentro de la misma transacción. Un aviso resuelto SHALL quedar fuera del conteo y uno reactivado SHALL recuperar su estado sin leer.

#### Scenario: Guardar un cambio que afecta las alertas

- **WHEN** la interfaz confirma un movimiento, ajuste, transferencia, recepción o un cambio de producto o vencimiento que pueda afectar las condiciones
- **THEN** la campana SHALL consultar el contador actualizado desde la misma pantalla para las personas autorizadas. La confirmación de inventario SHALL ser independiente del resultado de esa consulta.

### Requirement: Lectura acotada durante la reconciliación

La reconciliación SHALL recuperar de PostgreSQL los productos por debajo de su mínimo global y los lotes con saldo que estén vencidos o dentro de la ventana de vencimiento. SHALL leer los antecedentes activos y aquellos cuya condición reaparece en la empresa activa.

#### Scenario: Reconciliar con antecedentes resueltos y condiciones vigentes

- **WHEN** hay alertas activas sin condición vigente, condiciones que reaparecen y antecedentes resueltos ajenos a las condiciones observadas
- **THEN** las primeras se resuelven, las que reaparecen se reactivan con lecturas reiniciadas y los demás antecedentes se conservan sin cargarse en la reconciliación

#### Scenario: Fechas y umbrales en el borde del conjunto de alertas

- **WHEN** un producto alcanza su mínimo o un lote con saldo está al final del día 30 o al comienzo del día 31
- **THEN** se omite el producto que alcanza el mínimo, se incluye el lote del día 30 y se omite el del día 31

### Requirement: Acceso al stock del producto desde la alerta

Las superficies que muestran alertas de stock bajo SHALL ofrecer un enlace a todas las posiciones del producto dentro de la empresa activa. Control de stock SHALL identificar el alcance, mantenerlo en todos los modos de filtro, la paginación y el CSV completo, y ofrecer acceso al listado general. El destino SHALL requerir permiso de lectura de stock.

#### Scenario: Producto distribuido entre almacenes y variantes
- **WHEN** se abre el stock desde una alerta de un producto con varias posiciones
- **THEN** el listado SHALL mostrar sus posiciones autorizadas y SHALL excluir las de otros productos aunque se cambie el modo de filtro o se exporten todos los resultados

#### Scenario: Producto sin posiciones o enlace fuera de su alcance
- **WHEN** el producto carece de posiciones o se abre un enlace con un identificador inválido, inexistente o ajeno
- **THEN** el listado SHALL mostrar un estado vacío y ofrecer acceso al listado general sin revelar datos de otras empresas

### Requirement: Paginación de alertas y notificaciones

Las pantallas de Alertas y Notificaciones SHALL consultar y mostrar hasta 20 alertas activas por página de la empresa autorizada. El servidor SHALL ordenar por activación más reciente y por identificador descendente para mantener el orden en los empates. Los enlaces SHALL conservar el modo de lectura seleccionado en Notificaciones.

#### Scenario: Más de una página de alertas
- **WHEN** el conjunto supera 20 alertas activas
- **THEN** el servidor SHALL limitar las filas devueltas a la página actual y la pantalla SHALL ofrecer navegación accesible a las páginas disponibles

#### Scenario: Consultar notificaciones sin leer
- **WHEN** una persona autorizada activa el filtro «Sin leer»
- **THEN** la consulta SHALL incluir solo alertas que esa persona aún tenga sin leer, empezando por la primera página. El filtro activo SHALL identificarse visualmente y para lectores de pantalla. El conteo personal SHALL anunciar los cambios y, al igual que la lectura colectiva, incluir todas las páginas de su empresa

#### Scenario: La última página pierde resultados
- **WHEN** una persona solicita una página que quedó fuera del conjunto por lecturas, resolución de alertas o un enlace anterior
- **THEN** la pantalla SHALL mostrar la última página disponible o un estado vacío adecuado si el conjunto se agotó

### Requirement: Lectura individual de la activación visible

La lectura individual SHALL incluir la fecha de activación del aviso mostrado. El servidor SHALL validar el valor y comprobarlo dentro de la transacción de lecturas del tenant. Cambiar datos de una condición activa conserva su fecha de activación. Reactivarla SHALL producir una fecha de activación distinta.

#### Scenario: Marcar desde una pestaña desactualizada

- **WHEN** un usuario intenta marcar como leída una activación que se resolvió o fue sustituida por otra de la misma alerta
- **THEN** el servidor devuelve `409` y conserva los estados de lectura. La interfaz anuncia el cambio y vuelve a consultar las notificaciones y el contador

#### Scenario: Leer la nueva activación

- **WHEN** una persona vuelve a marcar la alerta después de consultar la nueva activación
- **THEN** se guarda la lectura para esa persona con el alcance y la idempotencia habituales

#### Scenario: Falta la fecha de activación o es inválida

- **WHEN** la solicitud de lectura individual no identifica una activación con fecha ISO válida
- **THEN** el servidor rechaza la solicitud sin guardar una lectura

### Requirement: Continuidad del foco al guardar lecturas

Las superficies que permiten marcar alertas como leídas SHALL mantener el foco en la acción durante el guardado y evitar solicitudes repetidas desde esa acción. La confirmación SHALL anunciarse. Si la persona ya movió el foco, la respuesta MUST respetar su nueva ubicación.

#### Scenario: Marcar una alerta que permanece visible

- **WHEN** una persona mantiene el foco en la acción hasta que se guarda la lectura y la fila permanece en el listado
- **THEN** el foco SHALL pasar al enlace de esa alerta.

#### Scenario: Quitar una fila o terminar la lectura colectiva

- **WHEN** la lectura, el filtro vigente o un conflicto puede retirar la acción enfocada
- **THEN** el foco SHALL quedar en el filtro activo o en la sección de alertas. La interfaz SHALL actualizar el contador.

#### Scenario: Error recuperable

- **WHEN** la solicitud falla y la persona mantiene el foco en la acción
- **THEN** la interfaz SHALL anunciar el error y permitir reintentar desde el mismo control.

### Requirement: Filtro por tipo de alerta

Alertas y Notificaciones SHALL permitir consultar todos los tipos, stock bajo, lotes próximos a vencer o lotes vencidos. La consulta MUST aplicar el tipo dentro del alcance de la empresa y antes de paginar.

#### Scenario: Elegir tipo y estado de lectura

- **WHEN** una persona selecciona un tipo y activa «Sin leer»
- **THEN** la lista SHALL mostrar desde la primera página solo las alertas del tipo pendientes de lectura personal. El total del filtro SHALL indicar cuántas alertas de ese tipo tiene sin leer.

#### Scenario: Navegar y retirar el filtro

- **WHEN** una persona cambia de página o vuelve al selector de tipos
- **THEN** la navegación SHALL conservar el tipo y el modo de lectura. Al elegir todos los tipos SHALL volver a la primera página y conservar el modo de lectura de Notificaciones.

#### Scenario: Consultar un tipo sin coincidencias

- **WHEN** la consulta de un tipo no tiene resultados
- **THEN** la pantalla SHALL explicar que ese tipo no tiene alertas para el filtro vigente y permitir elegir otro tipo.

#### Scenario: Confirmar lecturas desde un listado filtrado

- **WHEN** una persona consulta un tipo y activa la lectura colectiva
- **THEN** la acción SHALL indicar su alcance y guardar la lectura personal para todas las alertas activas de la empresa. La campana SHALL seguir contando todos los tipos.

### Requirement: Reconciliación al confirmar lecturas

El servicio SHALL reconciliar las condiciones de la empresa activa dentro de la transacción de lectura y bajo el bloqueo por empresa. La lectura SHALL afectar solo al usuario autorizado que ejecuta la acción. La escritura SHALL verificar que la alerta todavía existe en la empresa y proteger su referencia hasta registrar la lectura.

#### Scenario: El inventario resuelve un aviso visible

- **WHEN** una persona intenta marcar un aviso visible cuya condición ya se resolvió desde que abrió la pantalla
- **THEN** el sistema SHALL guardar la reconciliación y devolver un conflicto sin registrar esa lectura. La interfaz SHALL anunciar el cambio y actualizar el listado y el contador

#### Scenario: Se elimina el producto o el lote del aviso visible

- **WHEN** se confirma la eliminación de la alerta antes de que el sistema pueda registrar su lectura individual
- **THEN** el servidor SHALL devolver HTTP 409 sin registrar la lectura. La interfaz SHALL anunciar el cambio, actualizar el listado y el contador, y dejar el foco en el filtro activo o el listado si la acción todavía tenía el foco.
- **AND** si la alerta está ausente en la empresa activa, la respuesta SHALL ser la misma aunque exista en otra empresa.

#### Scenario: Cambia el conjunto de alertas activas antes de la lectura colectiva

- **WHEN** se confirman todas las lecturas y las condiciones de inventario han cambiado desde que se abrió la pantalla
- **THEN** el sistema SHALL incluir todas las condiciones activas observadas, incluidas las nuevas, y excluir las resueltas. El estado de lectura de otras personas y empresas SHALL conservarse

#### Scenario: Se elimina un aviso al guardar todas las lecturas

- **WHEN** otra operación confirma la eliminación de una alerta antes de que la lectura colectiva obtenga el bloqueo de esa referencia
- **THEN** el servicio SHALL omitir el aviso retirado y registrar la lectura de las demás alertas que sigan vigentes para la persona autorizada.

### Requirement: Posiciones válidas al evaluar stock bajo

El saldo físico usado para la alerta de stock bajo MUST incluir únicamente posiciones de la empresa activa cuya variante pertenezca al producto y cuyo almacén pertenezca a esa empresa. Una posición inválida MUST NOT afectar la detección ni la cantidad de la alerta.

#### Scenario: Una referencia incompleta ocultaba una falta de stock

- **WHEN** el saldo físico válido es inferior al mínimo de un producto activo aunque otras filas superen el umbral
- **THEN** la reconciliación SHALL activar o actualizar la alerta con el saldo válido, usando cero si no hay posiciones válidas.

### Requirement: Confirmar lecturas y conteos antes de mostrarlos

El cliente MUST cotejar el estado 204 antes de anunciar el registro de una lectura. La campana SHALL mostrar un conteo validado o indicar su indisponibilidad.

#### Scenario: La respuesta de lectura no confirma el guardado

- **WHEN** una lectura individual o colectiva recibe una respuesta distinta de la confirmación esperada
- **THEN** la interfaz MUST evitar anunciar éxito y SHALL ofrecer un reintento junto al botón
- **AND** si la persona mantiene el foco en el botón, el error SHALL quedar asociado al control

#### Scenario: El conteo falla o tiene un formato inválido

- **WHEN** la campana recibe un error o un conteo inesperado
- **THEN** SHALL indicar que el contador no está disponible y conservar el enlace a Notificaciones
