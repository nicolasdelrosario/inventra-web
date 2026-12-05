# kardex-e-historial Specification

## Purpose

Esta capacidad define un kardex ordenable de forma estable y protege la continuidad de los saldos e historial frente a cambios o eliminación de entidades relacionadas.

## Requirements

### Requirement: Orden total y saldos consecutivos

El sistema MUST persistir una secuencia monotónica por empresa, producto, variante y almacén. MUST incrementarla y asignarla en la sección serializada que actualiza el saldo y registra el asiento, dentro de la misma transacción. El balance y el orden predeterminado MUST seguir la secuencia de cada posición. La tabla SHALL identificar «Secuencia por posición» como orden predeterminado y permitir ordenar por la fecha registrada.

#### Scenario: Varias partidas de la misma clave en una transacción

- **WHEN** una transacción procesa varias partidas que modifican la misma clave de inventario
- **THEN** cada evento MUST recibir secuencia estrictamente creciente en el orden serializado de actualización y cada balance MUST partir del balance del evento anterior

#### Scenario: Transacciones concurrentes con timestamps distintos

- **WHEN** transacciones concurrentes modifican la misma clave y su orden por `createdAt` difiere del orden serializado en que actualizan el saldo
- **THEN** el orden por secuencia y los balances MUST seguir la secuencia monotónica asignada durante las actualizaciones serializadas, independientemente de timestamps o UUID

#### Scenario: Lecturas repetidas

- **WHEN** se consulta el historial sin cambios de datos
- **THEN** el sistema MUST devolver los eventos en el mismo orden total

#### Scenario: Vista que combina varias claves

- **WHEN** una consulta combina eventos de productos, variantes o almacenes distintos y usa el orden por secuencia
- **THEN** el historial MUST agrupar las filas por posición y aplicar la dirección de la secuencia dentro de cada grupo. Cada evento MUST conservar e identificar su secuencia por clave, y la presentación MUST NOT afirmar que dichas secuencias comparan el orden global entre claves

#### Scenario: Historial anterior sin secuencia

- **WHEN** se despliega la secuencia para eventos nuevos y hay registros históricos sin número de secuencia
- **THEN** el sistema MUST dejar esos registros sin orden inventado ni recomputación de saldos y MUST limitarse a diagnóstico o plan de migración sujeto a aprobación explícita

#### Scenario: Historial mixto antes y después del despliegue

- **WHEN** una consulta incluye registros históricos sin secuencia y eventos nuevos con secuencia
- **THEN** el sistema MUST identificar los registros sin secuencia como históricos no ordenados por el nuevo criterio y MUST NOT presentarlos como si compartieran una secuencia reconstruida. Al ordenar por secuencia, los registros previos quedan al final de su posición

#### Scenario: Ordenar por fecha en una consulta autorizada

- **WHEN** una persona elige «Fecha» como criterio principal, incluso si el orden de las fechas difiere del orden de las secuencias
- **THEN** la tabla y el CSV SHALL ordenar por la fecha registrada y aplicar un desempate estable entre páginas. Los ámbitos, filtros, permisos, secuencias y saldos MUST conservarse

### Requirement: Valores en céntimos sin imponer valoración
El sistema MUST conservar importes en céntimos y exigir coherencia aritmética del importe registrado por cada evento y balance asociado. La especificación MUST NOT imponer FIFO, costo promedio u otra política de valoración no acordada.

#### Scenario: Movimiento con importe conocido
- **WHEN** una partida se registra con costo unitario en céntimos
- **THEN** el importe total del evento MUST ser cantidad por costo unitario y el balance de valor MUST ser consistente con el evento según el criterio de valoración vigente

#### Scenario: No existe costo provisto
- **WHEN** una operación no incluye costo
- **THEN** el historial MUST representar esa ausencia según el comportamiento explícito del dominio y MUST NOT inferir un método contable

#### Scenario: Costo positivo con historial legado sin secuencia
- **WHEN** se intenta registrar un evento con costo positivo para una clave que tiene historial sin secuencia y saldo positivo sin valor monetario aprobado
- **THEN** el sistema MUST rechazar el evento sin modificar saldos hasta que exista un saldo monetario inicial aprobado

#### Scenario: Entrada con costo sobre stock legado
- **WHEN** se registra una entrada con costo positivo para una clave con saldo positivo e historial sin secuencia ni valor inicial aprobado
- **THEN** el sistema MUST rechazar la operación y revertir el movimiento, el stock y el kardex

#### Scenario: Salida con costo sobre stock legado
- **WHEN** se registra una salida con costo positivo para una clave con saldo positivo e historial sin secuencia ni valor inicial aprobado
- **THEN** el sistema MUST rechazar la operación y revertir el movimiento, el stock y el kardex

### Requirement: Preservar historial referenciado
El sistema MUST impedir que la eliminación de producto, variante, almacén o lote referenciado destruya movimientos o registros kardex. Cuando corresponda, MUST ofrecer desactivación o denegar eliminación física y conservar identificadores y asociaciones históricas.

#### Scenario: Eliminar entidad referenciada
- **WHEN** se solicita eliminar una entidad con movimientos, stock o registros kardex asociados
- **THEN** el sistema MUST preservar el historial, rechazando el borrado destructivo o usando una estrategia no destructiva

#### Scenario: Desactivar entidad con historial
- **WHEN** se desactiva una entidad usada en registros previos
- **THEN** las consultas históricas MUST seguir mostrando esos registros con su trazabilidad disponible

### Requirement: Diagnóstico histórico no destructivo

La detección de divergencias entre stock, lotes y kardex MUST ser de solo lectura y no modificar los datos. La reconciliación y creación de movimientos compensatorios quedan fuera de esta capacidad y MUST requerir una decisión y aprobación explícitas en un cambio posterior. El Kardex SHALL enlazar a una vista paginada con los descuadres y asientos sin secuencia autorizados para la empresa activa.

#### Scenario: Se detecta discrepancia

- **WHEN** una revisión encuentra saldos históricos divergentes
- **THEN** el sistema MUST informar la discrepancia sin reescribir registros ni saldos

#### Scenario: Diagnóstico sin reconciliación

- **WHEN** el diagnóstico informa una discrepancia
- **THEN** el sistema MUST conservar stock, lotes, movimientos e historial sin cambios

#### Scenario: Total de lotes por encima del límite del stock

- **WHEN** la suma histórica de lotes excede el rango de una posición de stock
- **THEN** el diagnóstico SHALL mostrar el total exacto y el saldo registrado. Los totales fuera del rango seguro de JavaScript SHALL representarse como cadenas decimales enteras

#### Scenario: La posición de stock está ausente

- **WHEN** un saldo de lotes o el último saldo secuenciado es distinto de cero y falta la posición de stock
- **THEN** el diagnóstico SHALL indicar el saldo disponible en la fuente y distinguir el stock ausente del saldo registrado en cero

#### Scenario: Consultar una discrepancia desde Kardex

- **WHEN** una persona autorizada abre el diagnóstico en la web
- **THEN** puede leer los saldos, el motivo y las referencias de su empresa sin desplazamiento horizontal a 320 px, navegar entre páginas y abrir los registros para los que tiene permiso de lectura

#### Scenario: Acceso al diagnóstico sin permiso

- **WHEN** una persona sin permiso de lectura de Kardex solicita el diagnóstico
- **THEN** la API y la vista SHALL denegar el acceso a los datos

### Requirement: Acceso al historial
El sistema MUST aplicar separación por empresa y autorización en servidor a lecturas y operaciones de historial, según `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`.

#### Scenario: Consulta de historial ajeno
- **WHEN** se consulta un kardex asociado a una empresa distinta de la activa
- **THEN** el sistema MUST denegar la consulta sin revelar registros

### Requirement: Lectura fiel de cantidades e importes
El historial MUST mostrar y exportar las cantidades y los importes registrados para cada evento autorizado, sin sustituir valores existentes por ausencia ni recalcularlos.

#### Scenario: Entrada con costo registrado
- **WHEN** una persona autorizada consulta o exporta un evento de entrada con cantidad, saldo y costo total registrados
- **THEN** la tabla y la exportación muestran esos valores del evento correspondiente, respetando el tenant activo y la representación monetaria existente

#### Scenario: Valor ausente o cero
- **WHEN** un valor registrado es cero o está ausente
- **THEN** la interfaz distingue el cero de la ausencia sin inventar importes

### Requirement: Precisión de importes y saldos grandes
El sistema MUST conservar el importe y saldo exactos en céntimos para movimientos con cantidades y costos unitarios válidos. Las consultas del kardex MUST representar enteros seguros de JavaScript como números y los importes mayores como cadenas decimales enteras. La tabla y la exportación MUST conservar cada céntimo.

#### Scenario: Importe superior al rango seguro de JavaScript
- **WHEN** una persona autorizada registra una entrada con cantidad y costo válidos cuyo producto supera el rango seguro de JavaScript
- **THEN** el sistema MUST registrar la entrada completa y devolver el importe y saldo exactos en las consultas autorizadas y en la exportación

#### Scenario: Transferencia parcial de stock valorizado
- **WHEN** se transfiere parte de un saldo de valor grande
- **THEN** el costo total de salida MUST coincidir con el de entrada en el destino y el valor combinado de ambos almacenes MUST conservarse

#### Scenario: Ampliación sobre historial existente
- **WHEN** se aplica la migración a una base con registros de kardex anteriores
- **THEN** todos los registros y sus importes MUST conservarse y los importes dentro del rango seguro MUST seguir devolviéndose como números

### Requirement: Borrado atómico de selecciones de catálogo

El sistema MUST eliminar una selección de productos o de variantes como una sola operación autorizada de la empresa activa. MUST rechazar toda la selección si un registro está ausente, fuera de alcance o protegido por una referencia. La auditoría de cada producto eliminado MUST guardarse en la misma transacción. Si hay un conflicto de referencias, el diálogo MUST mantener la selección y orientar a la desactivación.

#### Scenario: Una fila está protegida

- **WHEN** la selección mezcla registros eliminables con un producto o variante que tiene una referencia protegida
- **THEN** el sistema conserva todos los registros y su historial, y el diálogo explica que pueden desactivar el registro protegido desde la edición

#### Scenario: Una fila es ajena o inexistente

- **WHEN** un usuario intenta eliminar una selección que incluye un registro de otra empresa o inexistente
- **THEN** el servidor rechaza toda la selección sin exponer datos ajenos

#### Scenario: Selección permitida

- **WHEN** una persona con permiso elimina una selección disponible de su empresa
- **THEN** el sistema elimina toda la selección y guarda un evento por cada producto eliminado

### Requirement: Borrado atómico de selecciones de lotes y almacenes

El sistema MUST eliminar cada selección de lotes o de almacenes como una sola operación autorizada de la empresa activa. MUST conservar todos los registros cuando falte uno, pertenezca a otra empresa o tenga saldo o referencias protegidas. El diálogo MUST mostrar el conflicto y permitir volver a la selección.

#### Scenario: Registro protegido dentro de la selección

- **WHEN** una selección incluye un almacén referenciado o un lote con saldo, historial o una recepción asociada
- **THEN** el servidor rechaza la selección completa y conserva los identificadores y referencias existentes

#### Scenario: Movimiento concurrente sobre un lote

- **WHEN** coincide el borrado de una selección con un movimiento que usa uno de esos lotes
- **THEN** el resultado conserva la coherencia del lote, el movimiento, las existencias y el kardex sin borrar parcialmente la selección

### Requirement: Mantener el historial limitado al lote seleccionado

Cuando una consulta contiene identificadores de lote, el historial MUST limitar filas, paginación y exportación a esos lotes y sus posiciones dentro de la empresa activa. Los filtros de la tabla SHALL operar dentro de ese ámbito en todos los modos. La interfaz SHALL identificar el filtro y permitir quitarlo.

#### Scenario: Filtros avanzados y exportación

- **WHEN** se usa el filtro de un lote con filtros avanzados, búsqueda por comando o con el CSV
- **THEN** el resultado SHALL seguir limitado a los eventos del lote. Un lote con el mismo número de otra variante o almacén queda fuera de la consulta.

#### Scenario: Lote ajeno, inválido o sin historial

- **WHEN** el identificador no es válido, no corresponde a un lote de la empresa activa o ese lote carece de historial
- **THEN** el historial SHALL mostrar un resultado vacío sin añadir otros lotes o exponer datos ajenos.

### Requirement: Rastrear un asiento hasta su movimiento

El Kardex SHALL mostrar y exportar la referencia del movimiento y admitir búsqueda por ella. El ordenamiento por referencia y número de lote SHALL usar los valores mostrados. El Kardex SHALL enlazar el detalle si el movimiento pertenece a la empresa activa y el rol puede leerlo. El detalle SHALL ofrecer el historial de ese movimiento a los roles con permiso de lectura del Kardex.

#### Scenario: Movimiento con referencia o sin ella

- **WHEN** se consulta un asiento con un movimiento accesible
- **THEN** la vista SHALL permitir abrir el movimiento por su referencia o mediante «Ver movimiento» cuando no tenga referencia. El CSV conserva el valor de referencia almacenado.

#### Scenario: Historial de una transferencia

- **WHEN** se abre el Kardex desde el detalle de una transferencia
- **THEN** el Kardex SHALL incluir los asientos registrados de origen y destino del movimiento exacto. El filtro SHALL conservarse al cambiar de modo y al exportar, combinándose con el filtro por lote cuando ambos existan.

#### Scenario: Acceso limitado o movimiento inválido

- **WHEN** el rol carece del permiso de destino o la referencia de movimiento es ajena, ausente o inválida
- **THEN** la interfaz SHALL omitir el enlace no autorizado y la consulta por un identificador ajeno o inválido SHALL mostrar un resultado vacío sin revelar movimientos de otra empresa.

### Requirement: Validación del importe exacto sobre saldos sin valoración

El Kardex SHALL incluir el importe total explícito al decidir si una operación con valor puede incorporarse a un saldo positivo sin valor registrado. Cuando existe historial secuenciado en la posición, el mensaje SHALL identificar el producto, la variante y si el saldo pertenece al origen o al destino.

#### Scenario: Transferencia con costo unitario redondeado a cero
- **WHEN** la entrada en el almacén de destino tiene importe positivo y costo unitario redondeado a cero, y la posición de destino tiene existencias sin valoración
- **THEN** la transacción SHALL rechazar la transferencia y conservar existencias, secuencias e historial de ambos almacenes

### Requirement: Acceso al Kardex del producto desde el catálogo

La ficha SHALL ofrecer el enlace al Kardex del producto a quien pueda leer el historial. El alcance de producto SHALL aplicarse junto con los demás filtros y límites de empresa a la tabla, la paginación y la exportación. La vista SHALL identificar el producto autorizado y permitir volver a la ficha si el usuario puede leerla.

#### Scenario: Cambiar de modo de filtro o exportar desde el historial del producto
- **WHEN** se abre el Kardex desde una ficha autorizada y se cambia de modo, página o se exportan los resultados
- **THEN** el historial SHALL incluir únicamente asientos del producto en su empresa, incluyendo los de origen y destino de sus transferencias

#### Scenario: Identificador inválido, inexistente o ajeno
- **WHEN** se consulta una ficha con un identificador inválido o se abre el historial con un alcance de producto inválido, inexistente o ajeno
- **THEN** la ficha SHALL responder como recurso no encontrado, y el historial SHALL quedar vacío sin revelar datos de otro producto o empresa

### Requirement: Consulta de posiciones que impiden valorar el inventario

La aplicación SHALL permitir a las personas con permiso de lectura de Kardex consultar las posiciones con saldo positivo que impiden calcular una valoración completa. La lectura SHALL respetar la empresa activa y mostrar la causa, el producto, la variante, el almacén y los saldos registrados cuando existan.

#### Scenario: Historial de valoración incompleto
- **WHEN** una posición positiva carece de asiento secuenciado, su secuencia o cantidad no coincide con el último asiento o ese saldo carece de valor positivo
- **THEN** la lista SHALL identificar la posición y el motivo, con navegación por páginas y enlaces autorizados al stock y al historial

### Requirement: Identificación y búsqueda de variantes en Kardex

La tabla de Kardex y sus CSV SHALL incluir el SKU de variante junto al producto y el almacén. El filtro por SKU SHALL respetar la empresa y los ámbitos de producto, lote y movimiento. La exportación de todos los resultados MUST aplicar el mismo filtro y orden que la consulta visible.

#### Scenario: Variantes de un mismo producto

- **WHEN** el historial reúne asientos de dos variantes de un producto
- **THEN** la tabla y los CSV SHALL identificar cada posición mediante el SKU de su variante, con su secuencia y saldo.

#### Scenario: Buscar un SKU en el historial

- **WHEN** la persona busca un SKU en los filtros básicos, avanzados o por comandos
- **THEN** la tabla, la paginación y el CSV filtrado MUST incluir las coincidencias autorizadas. Los operadores de contiene SHALL tratar los caracteres del SKU como texto literal.

#### Scenario: Variante histórica fuera de alcance

- **WHEN** el vínculo histórico a una variante está ausente o apunta fuera del producto y empresa autorizados
- **THEN** el listado y su CSV MUST dejar vacío el SKU de esa relación.

### Requirement: Diagnóstico de referencias inconsistentes en posiciones con saldo

El diagnóstico de valoración SHALL identificar las posiciones positivas de la empresa activa con referencias inconsistentes. Los nombres y enlaces SHALL basarse en registros verificados de esa empresa.

#### Scenario: Posición positiva con una variante o almacén incompatibles

- **WHEN** la consulta detecta referencias inválidas en una posición de stock
- **THEN** el diagnóstico SHALL explicar la causa y mostrar los datos verificables. El enlace a la fila local de stock SHALL exigir permiso de lectura de stock y el enlace a Kardex SHALL mostrarse únicamente cuando se pueda verificar la posición completa.

### Requirement: Historial limitado a la posición del diagnóstico

El enlace de Kardex desde el diagnóstico SHALL abrir los asientos del producto, variante y almacén de la posición seleccionada. Los filtros simples y avanzados, la paginación y el CSV SHALL conservar ese alcance. La página SHALL identificar el alcance y enlazar al historial general.

#### Scenario: Cambiar el modo de filtro desde una posición

- **WHEN** una persona abre el Kardex desde el diagnóstico y cambia de modo de filtro
- **THEN** el historial y su exportación SHALL conservar el producto, la variante y el almacén originales.

#### Scenario: Identificador fuera de alcance

- **WHEN** la posición no existe, no tiene referencias válidas o pertenece a otra empresa
- **THEN** el historial MUST quedar vacío sin exponer datos ajenos.

### Requirement: Consultar Kardex desde las existencias

Control de stock y la vista de lotes de una posición SHALL ofrecer «Ver en Kardex» a quien tenga permiso de lectura de Kardex y pueda consultar una posición con referencias válidas. El destino SHALL quedar limitado a esa posición.

#### Scenario: Investigar una posición desde stock o lotes

- **WHEN** una persona autorizada activa «Ver en Kardex» desde la fila de stock o los lotes de la posición
- **THEN** el historial SHALL conservar el producto, la variante y el almacén de la posición al aplicar filtros y al exportar.

#### Scenario: Sin permiso o con referencias inválidas

- **WHEN** falta el permiso de Kardex o alguna referencia de la posición no se puede comprobar en su empresa
- **THEN** la vista SHALL omitir el enlace al historial.

### Requirement: Recuperación de página del diagnóstico de saldos

Cuando una página solicitada queda fuera de rango, la interfaz SHALL ofrecer la última página disponible. Los enlaces de paginación SHALL posicionar el foco al inicio de la lista de resultados.

#### Scenario: La página guardada queda fuera de rango

- **WHEN** el diagnóstico tiene discrepancias y la página solicitada es posterior a la última
- **THEN** la pantalla SHALL avisar que la página ya no está disponible y ofrecer la última página existente

#### Scenario: El diagnóstico está vacío

- **WHEN** el diagnóstico carece de discrepancias, incluso al visitar un enlace antiguo
- **THEN** la pantalla SHALL comunicar que no se encontraron descuadres ni asientos sin secuencia

#### Scenario: Parámetros de paginación inválidos en la API

- **WHEN** se solicita un número de página inválido para los listados o un tamaño fuera del intervalo de 1 a 100 filas
- **THEN** la API MUST devolver 400 sin ejecutar el diagnóstico

### Requirement: Motivos del diagnóstico de valoración

El diagnóstico SHALL mostrar todas las posiciones pendientes o limitarse a referencias inconsistentes o a costos y saldos. La consulta MUST aplicar el motivo antes de ordenar y paginar y mantener el permiso de lectura de Kardex y la empresa activa.

#### Scenario: Navegar dentro de un motivo

- **WHEN** una persona elige un motivo desde el resumen o el diagnóstico
- **THEN** la lista SHALL identificar el motivo activo y la paginación SHALL conservarlo y enfocar los resultados

#### Scenario: Consultar un motivo sin coincidencias

- **WHEN** se solicita un motivo sin posiciones pendientes
- **THEN** la pantalla SHALL ofrecer el estado vacío para ese motivo y permitir consultar todos los motivos
