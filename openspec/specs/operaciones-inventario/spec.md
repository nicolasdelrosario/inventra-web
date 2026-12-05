# Operaciones de inventario Specification

## Purpose

Esta capacidad define operaciones de inventario transaccionales y consistentes entre existencias, movimientos, lotes aplicables y kardex, preservando el saldo disponible y la trazabilidad.

## Requirements

### Requirement: Cambios de stock trazables y atómicos

El sistema MUST registrar todo ajuste, entrada, salida o transferencia que cambie existencias mediante movimiento y partidas, actualizar stock y kardex en una única transacción, y actualizar lotes cuando sean aplicables. Un fallo de cualquiera de esos pasos MUST revertir el conjunto.

#### Scenario: Fallo parcial en una operación

- **WHEN** falla una escritura de stock, partida, lote o kardex durante una operación
- **THEN** el sistema MUST revertir todas las escrituras de esa operación y conservar los saldos previos

#### Scenario: Ajuste manual

- **WHEN** una persona autorizada confirma un ajuste de inventario
- **THEN** el sistema MUST conservar el saldo anterior en el historial y registrar movimiento, delta resultante y nuevo saldo de forma vinculada

#### Scenario: Ajuste sin cambio de saldo

- **WHEN** tanto la cantidad física como la reservada coinciden con el saldo existente
- **THEN** la hoja SHALL indicar que se requiere un cambio para ajustar y el servidor MUST devolver el saldo actual sin actualizar la fila ni crear un movimiento o evento kardex vacío.

#### Scenario: Movimiento valorizado sobre stock legado sin balance monetario

- **WHEN** se intenta registrar una entrada, salida o transferencia con costo positivo para una clave que tiene stock físico pero no historial kardex
- **THEN** el sistema MUST rechazarla sin escrituras hasta que exista un saldo monetario inicial aprobado

### Requirement: Cantidades enteras y disponibilidad no reservada
El sistema MUST aceptar cantidades de unidades como enteros positivos para entradas, salidas y transferencias; los ajustes MUST mantener `0 <= reservedQuantity <= quantity`, y las salidas/transferencias no MUST consumir unidades reservadas. Los cambios de cantidad no MUST usar decimales mientras el modelo persistente sea entero.

#### Scenario: Cantidad fraccionaria
- **WHEN** una solicitud de movimiento o ajuste contiene una cantidad fraccionaria
- **THEN** el sistema MUST rechazarla antes de modificar cualquier dato

#### Scenario: Salida excede disponible
- **WHEN** una salida o transferencia solicita más que `quantity - reservedQuantity`
- **THEN** el sistema MUST rechazar la operación y dejar stock, lotes e historial sin cambios

#### Scenario: Ajuste deja reserva superior al saldo
- **WHEN** un ajuste solicita `reservedQuantity > quantity`
- **THEN** el sistema MUST rechazarlo sin modificar el saldo

### Requirement: Transferencia atómica con disponibilidad concurrente
El sistema MUST descontar una transferencia del almacén origen y acreditarla en destino como un único hecho trazable. La validación y descuento MUST ser atómicos respecto de solicitudes concurrentes para impedir saldos negativos o consumir reservas.

#### Scenario: Dos transferencias compiten por el mismo saldo
- **WHEN** dos transferencias concurrentes intentan consumir unidades cuya suma supera el disponible
- **THEN** como máximo se confirmarán transferencias cuya suma no exceda el disponible inicial y el stock final no será negativo

#### Scenario: Transferencia entre almacenes distintos
- **WHEN** se confirma una transferencia válida
- **THEN** el origen disminuirá y el destino aumentará exactamente la misma cantidad, con historial vinculado para ambas ubicaciones

### Requirement: Aislamiento y autorización de operaciones
El sistema MUST limitar lectura y escritura a la empresa activa y MUST comprobar en servidor que la persona tiene permiso para ejecutar cada operación, conforme a `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`.

#### Scenario: Referencias de otra empresa
- **WHEN** una solicitud incluye producto, variante o almacén que pertenece a otra empresa
- **THEN** el sistema MUST rechazarla sin revelar ni modificar datos de esa empresa

#### Scenario: Rol sin permiso
- **WHEN** una persona autenticada sin permiso de modificación intenta ajustar, transferir o registrar movimientos
- **THEN** el servidor MUST denegar la operación y mantener los datos intactos

### Requirement: Conservar el costo capturado en entradas
El sistema MUST persistir el costo unitario introducido para cada partida de entrada y MUST actualizar con ese costo los valores monetarios del kardex y del saldo.

#### Scenario: Entrada con costos unitarios
- **WHEN** una persona autorizada registra una entrada con una o más partidas y un costo unitario positivo para cada una
- **THEN** cada partida y su registro de kardex conservan el costo equivalente en céntimos y el saldo monetario se calcula con ese valor

### Requirement: Ocultar creación de movimientos sin permiso
La interfaz MUST mostrar la acción para crear movimientos solo a las personas que tengan el permiso `CREATE_MOVEMENT`; la autorización del servidor continúa siendo obligatoria.

#### Scenario: Usuario sin permiso de creación
- **WHEN** una persona puede leer movimientos, pero no tiene `CREATE_MOVEMENT`
- **THEN** la lista de movimientos no muestra la acción «Nuevo movimiento» y el servidor sigue rechazando intentos de creación

#### Scenario: Usuario autorizado para crear movimientos
- **WHEN** una persona tiene `CREATE_MOVEMENT`
- **THEN** la lista de movimientos muestra la acción «Nuevo movimiento» y permite abrir el formulario

### Requirement: Validación de enteros y límites de precios y umbrales

El servidor MUST validar que los precios en céntimos y los umbrales de stock sean enteros dentro de los límites del dominio al crear o actualizar. MUST rechazar fracciones, valores no numéricos, negativos fuera del dominio y valores por encima del límite. Un mínimo de cero desactiva la alerta de stock bajo. Un máximo de cero indica que está sin configurar. Un máximo positivo MUST ser igual o mayor que el mínimo.

#### Scenario: Precio fraccionario o fuera de rango
- **WHEN** se crea o actualiza un precio que contiene fracción de céntimo, es negativo o supera el límite permitido
- **THEN** el sistema rechaza la mutación y conserva el precio previo

#### Scenario: Umbral fraccionario o fuera de rango
- **WHEN** se crea o actualiza un umbral de existencias que no es entero o está fuera de los límites permitidos
- **THEN** el sistema rechaza la mutación y conserva el umbral previo

#### Scenario: Valores enteros dentro de límites
- **WHEN** se envían precios y umbrales enteros comprendidos en sus límites permitidos, con un rango coherente
- **THEN** el sistema acepta la mutación si también se cumplen autorización y aislamiento por tenant

#### Scenario: Crear o editar un producto sin máximo
- **WHEN** se guarda un producto con máximo de cero
- **THEN** el sistema SHALL aceptar el valor y la ficha SHALL indicar que el máximo está sin configurar

#### Scenario: Configurar un máximo por debajo del mínimo
- **WHEN** se intenta guardar un máximo positivo menor que el mínimo
- **THEN** el servidor SHALL rechazar el cambio y el formulario SHALL mostrar el error junto al máximo, conservar los campos y permitir corregir el rango

#### Scenario: Consultar el mínimo de un producto
- **WHEN** se configura el stock mínimo
- **THEN** el formulario SHALL explicar que el saldo físico total incluye todas las variantes y almacenes. La ficha SHALL indicar si la alerta de stock bajo está desactivada.

### Requirement: Corrección de costos rechazados
El sistema MUST validar que el costo unitario convertido a céntimos cabe en el rango admitido antes de guardar. Si el servidor rechaza el registro, el formulario MUST mostrar el error y conservar los datos editables para reintentar.

#### Scenario: Costo unitario fuera de rango
- **WHEN** se intenta registrar un movimiento con un costo unitario superior a 2 147 483 647 céntimos
- **THEN** el sistema MUST mostrar un error de validación sin registrar el movimiento ni modificar el stock o el kardex

#### Scenario: Corrección después de un rechazo
- **WHEN** se rechaza una operación y la persona corrige los datos en el formulario abierto
- **THEN** la persona MUST poder reintentar el registro con los valores corregidos

### Requirement: Coordinación entre ajustes y movimientos

El sistema MUST adquirir los bloqueos de inventario en un orden común al ajustar y registrar movimientos. Los ajustes iniciados desde la interfaz MUST comprobar el saldo físico y reservado que la persona vio antes de registrar la diferencia.

#### Scenario: Ajuste y entrada concurrentes

- **WHEN** una entrada y un ajuste compiten por la misma posición y ambas solicitudes son válidas al ejecutarse
- **THEN** ambas operaciones MUST poder completarse en orden serial y dejar stock y kardex coherentes

#### Scenario: Cambió el saldo de referencia

- **WHEN** la cantidad física o reservada cambia después de abrir un ajuste
- **THEN** el servidor MUST rechazar el ajuste desactualizado como conflicto sin modificar el stock o kardex. La hoja MUST permitir consultar el nuevo saldo antes de volver a enviar.

#### Scenario: Revisar y conservar el ajuste

- **WHEN** la persona elige conservar su ajuste tras un cambio de saldo
- **THEN** la hoja SHALL conservar los valores editados, usar el saldo nuevo para los campos intactos y volver a validar el resultado. El envío MUST requerir confirmación sobre el nuevo saldo de referencia.

#### Scenario: Usar el saldo actualizado

- **WHEN** la persona decide cargar el saldo actual completo
- **THEN** la hoja SHALL sustituir ambas cantidades por los valores actuales y conservar la posición seleccionada.

### Requirement: Disponibilidad visible en transferencias
La hoja de transferencia MUST mostrar el saldo de origen disponible para la posición seleccionada, respetando reservas, lotes vigentes y ámbito de empresa. Si el servidor rechaza el registro, la hoja MUST anunciar el error y conservar los datos para su corrección.

#### Scenario: Transferencia con reservas o lotes vencidos
- **WHEN** se eligen producto, variante y almacén origen con reservas o lotes no elegibles
- **THEN** el formulario MUST mostrar el límite actual para una transferencia automática

#### Scenario: Solicitud con posición ajena
- **WHEN** la consulta de saldo recibe el producto, variante o almacén de otra empresa
- **THEN** el servidor MUST rechazar la consulta sin revelar ese saldo

### Requirement: Datos coherentes al cambiar de tipo de movimiento

Al cambiar de tipo, la hoja SHALL seleccionar su motivo predeterminado y descartar los almacenes que dejan de corresponder a la operación. Una entrada MUST registrar solo el almacén destino y una salida solo el almacén origen. Una transferencia MUST registrar ambos almacenes y deben ser distintos. La validación MUST ejecutarse en el servidor antes de modificar existencias, lotes, partidas o kardex.

#### Scenario: Cambio de una entrada a una salida

- **WHEN** se elige una salida después de seleccionar un almacén destino y capturar costos para una entrada
- **THEN** la hoja SHALL seleccionar Venta como motivo predeterminado, pedir el almacén origen y descartar el destino y los costos del borrador. El producto, la variante y la cantidad seguirán disponibles para registrar la salida.

#### Scenario: Transferencia incompleta o al mismo almacén

- **WHEN** se intenta registrar una transferencia con un almacén vacío o el mismo almacén en ambos roles
- **THEN** la hoja SHALL mostrar los errores junto a los campos, enfocar el primer almacén que requiere corrección y deshabilitar el almacén elegido en el selector opuesto. El servidor SHALL rechazar solicitudes con esa combinación sin escrituras.

#### Scenario: Entrada o salida con un almacén adicional

- **WHEN** una solicitud de entrada indica un origen o una solicitud de salida indica un destino
- **THEN** el servidor SHALL rechazar la operación y conservar los saldos y el historial.

#### Scenario: Registro en pantalla estrecha

- **WHEN** se abre la hoja de movimientos en móvil
- **THEN** la hoja SHALL aprovechar el ancho de la pantalla para mostrar los controles, sin desplazamiento horizontal.

### Requirement: Saldo transferible coherente en el listado de stock
El listado de stock y sus exportaciones SHALL mostrar el mismo saldo transferible que la consulta de una posición. El valor SHALL limitarse a las unidades sin reservar y, cuando el producto usa lotes, al saldo de lotes vigentes de la empresa y posición seleccionadas.

#### Scenario: Reservas y lotes vencidos
- **WHEN** una posición combina reservas, lotes vigentes y lotes vencidos
- **THEN** la tabla, su CSV y la hoja de transferencia SHALL mostrar el mismo límite, conservando visibles la cantidad física y la reserva.

#### Scenario: Orden por transferencia posible
- **WHEN** se ordena la tabla por saldo transferible
- **THEN** la consulta SHALL ordenar por el saldo calculado antes de paginar y mantener un orden estable en los empates.

#### Scenario: Enlace ordenado por saldo transferible
- **WHEN** se abre o recarga un enlace de stock que ordena por saldo transferible
- **THEN** los controles SHALL mostrar «Transferible» y la dirección activa, y el CSV de todos los resultados SHALL seguir la misma ordenación que la consulta paginada.

#### Scenario: Fila histórica sin referencias válidas
- **WHEN** el listado contiene una fila histórica cuyo producto, variante o almacén no se puede resolver dentro de su empresa
- **THEN** el saldo transferible SHALL ser cero y el cálculo SHALL excluir existencias y lotes de otras empresas o posiciones.

### Requirement: Captura de precios y códigos del catálogo

Los formularios de productos y variantes SHALL aceptar precios positivos en soles con hasta dos decimales y enviarlos en céntimos enteros dentro del rango admitido. El servidor SHALL rechazar nombres o SKU vacíos después de recortar espacios. El código de barras del producto SHALL poder eliminarse al guardarlo vacío.

#### Scenario: Precio válido escrito con coma o punto

- **WHEN** una persona crea o edita un producto o variante con un importe válido como 12,50 o 12.50
- **THEN** el servicio SHALL guardar 1250 céntimos y el formulario de edición SHALL mostrar el importe en soles

#### Scenario: Importe inválido

- **WHEN** la persona ingresa más de dos decimales, un precio no positivo o un precio fuera de rango
- **THEN** el formulario SHALL identificar el campo, conservar el resto del borrador y permitir la corrección

#### Scenario: Código de barras opcional

- **WHEN** se guarda un producto con el código de barras explícitamente vacío
- **THEN** se SHALL guardar sin código de barras; una actualización que omite el campo conserva el valor previo

### Requirement: Conflictos recuperables al guardar el catálogo

El servidor SHALL responder con conflicto cuando un SKU o código de barras infrinja su restricción de unicidad en la empresa. Los formularios SHALL mostrar el mensaje y conservar los valores editables. Las escrituras y la auditoría asociada SHALL conservar su atomicidad.

#### Scenario: SKU o código duplicado

- **WHEN** se crea o edita un registro cuyo código ya se usa dentro del alcance de la restricción
- **THEN** el servidor SHALL devolver 409 y conservar los registros previos; la persona podrá corregir el código y volver a guardar

#### Scenario: Variante duplicada dentro de un grupo

- **WHEN** un grupo de variantes contiene un SKU que entra en conflicto
- **THEN** el servidor SHALL rechazar el grupo completo sin guardar las variantes previas del mismo intento

#### Scenario: Código utilizado en otra empresa

- **WHEN** solo otro tenant utiliza el mismo código
- **THEN** el servidor SHALL permitir el guardado si los demás datos son válidos, sin revelar información de la otra empresa

### Requirement: Baja atómica de opciones y vínculos de proveedor

El sistema SHALL validar y procesar en una transacción cada selección de opciones o vínculos con proveedores. La operación SHALL respetar los permisos de la empresa. Ante una fila ausente, ajena o incompatible, SHALL conservar toda la selección y mostrar un error en la confirmación.

#### Scenario: Opción usada por una variante o con referencias incompatibles

- **WHEN** al menos una opción de la selección tiene valores usados por una variante o contiene referencias incompatibles con el alcance de empresa
- **THEN** se conservan todas las opciones y relaciones afectadas por la solicitud

#### Scenario: Variante concurrente con una baja de opciones

- **WHEN** la creación o edición de una variante usa un valor de una opción cuya baja se solicita al mismo tiempo
- **THEN** se conserva la opción si la escritura de la variante se completa primero; si la baja se completa primero, la variante con la referencia obsoleta se rechaza

#### Scenario: Valor usado en una referencia histórica

- **WHEN** se intenta retirar de una opción un valor que tiene una referencia histórica desde una variante
- **THEN** el sistema conserva el valor y su referencia, incluso si el respaldo histórico tiene un alcance de empresa incompatible

#### Scenario: Selección con un vínculo ajeno o que ya no existe

- **WHEN** el lote incluye un vínculo con proveedor fuera del alcance activo o que ya no existe
- **THEN** se conservan los demás vínculos y el diálogo muestra el error, sin anunciar una baja exitosa

#### Scenario: Retirar vínculos vigentes

- **WHEN** una cuenta autorizada retira una selección válida de vínculos con proveedores
- **THEN** la baja se aplica a las asociaciones y conserva los proveedores, las órdenes y el resto de los vínculos

### Requirement: Disponibilidad por ítem en la hoja de movimientos

La hoja SHALL mostrar el saldo consultado junto a la cantidad de cada salida o transferencia con posición de origen completa. El cálculo MUST considerar el saldo físico sin reservas, las demás cantidades para la misma posición y, cuando corresponda, los límites de los lotes. La consulta MUST usar el alcance de empresa y los permisos de lectura existentes. La transacción de registro MUST comprobar el saldo vigente.

#### Scenario: Varias partidas para una posición

- **WHEN** dos o más ítems indican el mismo producto, variante y almacén origen
- **THEN** la hoja SHALL mostrar para cada uno el saldo restante después de las otras cantidades y avisar si la cantidad solicitada excede el límite. Las partidas de otras posiciones conservan su saldo propio.

#### Scenario: Lotes explícitos y asignación automática

- **WHEN** la posición está habilitada para lotes y se elige una asignación automática o un lote explícito
- **THEN** el cálculo SHALL limitar la asignación automática al saldo vigente, el lote explícito a su propio saldo y todas las partidas a las unidades sin reservar. Las partidas automáticas y las explícitas de lotes vigentes comparten el saldo vigente.

#### Scenario: Saldo desactualizado o consulta fallida

- **WHEN** el registro se rechaza o falla la consulta de saldo
- **THEN** la hoja SHALL conservar las selecciones y las cantidades. Después de un rechazo del registro, volverá a consultar la disponibilidad. Si una consulta falla, ofrecerá un reintento sin mostrar un saldo como si estuviera confirmado.

### Requirement: Captura explícita de cantidades de ajuste

La hoja de ajuste SHALL distinguir un campo borrado del cero ingresado, validar las cantidades con las reglas de stock y mostrar el saldo resultante sin reservar antes de confirmar un cambio válido.

#### Scenario: Cantidad borrada o reserva incompatible

- **WHEN** se borra un campo de cantidad o se ingresa una cantidad incompatible con las reservas
- **THEN** la hoja SHALL conservar el valor editado, mostrar la causa junto al campo y evitar el envío. El cero explícito SHALL poder guardarse cuando respete las reglas de inventario.

#### Scenario: Cambio válido de cantidad o reservas

- **WHEN** el saldo final propuesto es válido y difiere del saldo consultado
- **THEN** la hoja SHALL mostrar la cantidad final sin reservar y permitir confirmar el ajuste.

### Requirement: Recuperación de referencias de movimiento duplicadas

El registro de movimientos SHALL devolver un conflicto recuperable cuando la referencia ya se use en la empresa activa. El conflicto SHALL conservar la atomicidad del movimiento y sus efectos. La interfaz SHALL identificar el campo, conservar el resto del formulario y permitir el reintento.

#### Scenario: Referencia ya registrada
- **WHEN** se intenta guardar un movimiento con una referencia existente en la empresa activa
- **THEN** la API SHALL responder 409, la interfaz SHALL mostrar el error junto a «Número de referencia» y SHALL permitir guardar al corregirla sin volver a ingresar los demás datos

#### Scenario: Dos solicitudes con la misma referencia
- **WHEN** dos solicitudes válidas de la empresa intentan registrar simultáneamente la misma referencia
- **THEN** solo una SHALL registrar el movimiento y actualizar el stock, los lotes y el Kardex. La otra SHALL devolver el conflicto.

### Requirement: Alta de un producto sin variantes comerciales

El alta autorizada de un producto sin variantes comerciales SHALL crear una variante activa «Estándar» del mismo tenant, con el SKU y los precios registrados en ese momento. Producto, variante y auditoría SHALL confirmarse juntos. La variante SHALL estar disponible en inventario y compras cuando el producto esté activo.

#### Scenario: Crear un producto simple
- **WHEN** una persona con permiso de producto y variante crea un producto sin variantes comerciales
- **THEN** el alta SHALL guardar una sola variante Estándar sin opciones y la persona SHALL poder usarla en la primera entrada de inventario

#### Scenario: Crear un producto con variantes comerciales
- **WHEN** una persona autorizada elige que el producto tiene variantes comerciales
- **THEN** el alta SHALL guardar el producto y la ficha SHALL permitir configurar sus variantes comerciales

#### Scenario: SKU estándar ocupado
- **WHEN** el SKU de la variante estándar ya se usa en una variante de la misma empresa
- **THEN** el servidor SHALL devolver `409`, conservar el catálogo y la auditoría previos y permitir corregir el borrador. Un SKU que solo se usa en otra empresa SHALL seguir disponible

#### Scenario: Producto existente sin variantes activas
- **WHEN** un borrador de movimiento selecciona un producto que carece de variantes activas
- **THEN** la hoja SHALL ofrecer acceso a su ficha y permitir volver a consultar las opciones conservando el resto del borrador

### Requirement: Referencia explícita de costo en la hoja de entrada

La hoja de entrada SHALL ofrecer el costo unitario vigente del catálogo para cada variante que tenga un costo positivo. La opción SHALL copiar su importe en soles al campo editable cuando se activa.

#### Scenario: Cambiar o aplicar el costo
- **WHEN** se elige usar el costo de catálogo o se cambia de variante después de capturar un costo
- **THEN** la hoja SHALL copiar el costo exacto al elegir la acción y SHALL limpiar el valor al cambiar de variante, conservando la cantidad y las demás partidas

### Requirement: Conservación de almacenes asignados a órdenes de compra

La baja individual o múltiple de almacenes SHALL conservar el destino de las órdenes de compra en cualquier estado. La validación y la baja SHALL aplicarse en una transacción.

#### Scenario: Baja de una selección con un destino asignado
- **WHEN** se intenta eliminar un almacén asociado con una orden de compra, aunque todavía no tenga stock, lotes o movimientos
- **THEN** el servidor SHALL responder `409`, conservar la selección completa y mantener el vínculo de la orden; el diálogo SHALL presentar el conflicto

#### Scenario: Guardar un destino al mismo tiempo que se intenta eliminar
- **WHEN** se guarda una orden mientras se elimina el almacén que usaría como destino
- **THEN** si la orden guarda primero el destino, el almacén SHALL conservarse y la baja SHALL rechazarse; si se elimina primero el almacén, la orden SHALL rechazar ese destino sin aplicar cambios

### Requirement: Contexto del conflicto en el registro de movimientos

La hoja de movimientos SHALL mostrar los conflictos de operación junto a los controles de envío, y asociar al campo «Número de referencia» únicamente el conflicto identificado por el servidor como duplicado de referencia.

#### Scenario: Transferencia rechazada por fechas distintas de lote
- **WHEN** el registro de una transferencia devuelve conflicto por fechas de lote
- **THEN** la hoja SHALL anunciar el motivo, conservar almacenes, lotes, cantidades y referencia del borrador, y permitir reintentar

### Requirement: Saldos del producto en el catálogo

La ficha SHALL mostrar a las personas con permiso de lectura de stock las existencias físicas, reservadas y transferibles agregadas para las ubicaciones del producto en su empresa. El saldo transferible SHALL sumar la disponibilidad calculada por posición.

#### Scenario: Un producto tiene varias posiciones
- **WHEN** se consulta un producto con saldos en varias variantes o almacenes y algunas unidades están reservadas o en lotes vencidos
- **THEN** la ficha SHALL mostrar el total de cada saldo y enlazar a todas las posiciones de ese producto. La vista de stock SHALL identificar el producto y permitir volver a la ficha si el usuario tiene permiso, incluso si el producto está inactivo

#### Scenario: Ficha sin permiso de stock o sin posiciones
- **WHEN** se abre la ficha sin permiso de stock o se consulta un producto autorizado sin posiciones
- **THEN** la ficha SHALL omitir los saldos y su enlace para el primer caso y mostrar valores cero para el segundo

#### Scenario: Se confirma un cambio mientras la ficha consulta el producto
- **WHEN** otra operación confirma cambios en el producto, sus etiquetas, campos personalizados o saldos durante la lectura de la ficha
- **THEN** la cabecera, los detalles y los saldos autorizados SHALL corresponder a una misma instantánea. La siguiente consulta SHALL incorporar el cambio confirmado

### Requirement: Búsqueda de catálogo al registrar movimientos

El selector SHALL buscar por nombre, SKU de producto o SKU de variante y mostrar nombre y SKU. El servidor MUST limitar la consulta a 20 productos de la empresa activa y exigir lectura de productos, stock al consultar saldo y variantes al devolver su detalle. Una entrada por compra o devolución SHALL ofrecer referencias activas. Una salida o traslado SHALL exigir el origen antes de buscar y ofrecer referencias con saldo físico en ese almacén, indicando las inactivas.

#### Scenario: Seleccionar una partida con el SKU de la variante

- **WHEN** el término coincide exactamente con el SKU de una sola variante elegible de un producto
- **THEN** la opción SHALL identificar el producto y el nombre y SKU de la variante y SHALL seleccionar ambos al confirmarla

#### Scenario: Búsqueda parcial o ambigua

- **WHEN** el término es parcial o coincide con más de una variante elegible de un producto
- **THEN** la opción SHALL permitir elegir el producto y continuar con la selección manual de variante

#### Scenario: Resultados vacíos o consulta de productos fallida

- **WHEN** el término carece de coincidencias o falla la consulta
- **THEN** el selector distingue los dos estados y permite corregir el término o reintentar manteniendo el borrador

#### Scenario: Datos inactivos o de otra empresa y permisos

- **WHEN** una consulta de sugerencias para compra o devolución coincide con un producto o variante inactivos, o una consulta de saldo apunta a un almacén de otra empresa
- **THEN** el servicio MUST excluir la coincidencia y MUST denegar la consulta si la persona carece del permiso requerido

#### Scenario: Cambiar el producto de una partida

- **WHEN** se elige otro producto o variante para un ítem que ya tiene lote, costo o cantidad
- **THEN** el formulario SHALL mantener la cantidad y los demás ítems y limpiar el lote y el costo asociados a la referencia anterior. La misma referencia SHALL conservar la edición

#### Scenario: Retirar saldo de un artículo inactivo

- **WHEN** se busca un SKU inactivo con saldo en el almacén origen de una salida o traslado
- **THEN** el selector identifica el estado y permite elegir la partida. El servidor verifica el saldo, las reservas y los lotes al registrar el retiro

#### Scenario: Una selección queda fuera del nuevo almacén

- **WHEN** se cambia el origen o se abre una operación desde una posición de Stock con un artículo inactivo
- **THEN** la interfaz conserva la identidad de las referencias elegidas y muestra su estado. Si el origen carece de saldo, SHALL indicar la condición y permitir corregir la partida

### Requirement: Destinos activos para nuevas entradas y transferencias

El servidor MUST exigir un almacén destino activo de la empresa al registrar una entrada o transferencia nueva y comprobar el estado vigente dentro de la transacción. La desactivación SHALL conservar las consultas, los ajustes de conteo y la posibilidad de retirar existencias mediante salidas o traslados desde ese almacén.

#### Scenario: Intento de ingresar existencias a un almacén inactivo
- **WHEN** se selecciona o se envía como destino de una entrada o transferencia un almacén inactivo
- **THEN** el selector SHALL indicar que está inactivo y el servidor MUST rechazar la solicitud sin cambiar partidas, existencias, lotes ni kardex

#### Scenario: Desactivación mientras se prepara un movimiento
- **WHEN** el almacén destino se desactiva después de iniciar el formulario
- **THEN** la hoja SHALL conservar el borrador, informar del conflicto y permitir elegir un destino activo

#### Scenario: Retirar existencias de un almacén inactivo
- **WHEN** una salida o transferencia válida parte de un almacén inactivo
- **THEN** el sistema SHALL permitir retirar el saldo conforme a las reglas vigentes y exigir un destino activo para la transferencia

### Requirement: Catálogo activo para entradas manuales

El servidor MUST comprobar el estado vigente del producto y de la variante antes de registrar una entrada manual por compra o devolución. Los ajustes de conteo y las recepciones de órdenes ya enviadas SHALL conservar sus reglas transaccionales.

#### Scenario: Desactivación mientras se prepara una entrada

- **WHEN** el producto o la variante de una partida por compra o devolución se desactiva tras abrir el formulario
- **THEN** la entrada se rechaza sin escrituras y la hoja conserva el borrador para elegir referencias activas

#### Scenario: Ajuste de conteo de un artículo inactivo

- **WHEN** una persona necesita corregir el saldo contado de un artículo inactivo
- **THEN** los selectores SHALL permitir identificarlo en la operación de ajuste. La corrección SHALL aplicar las reglas vigentes para existencias, reservas y lotes

### Requirement: Capacidad de saldo al ingresar existencias

Una entrada, una transferencia o una recepción SHALL respetar el saldo máximo de 2 147 483 647 unidades por posición y por lote. El sistema SHALL comprobar el saldo bajo los bloqueos de inventario y sumar todas las partidas dirigidas a la misma posición. El rechazo SHALL conservar el inventario, los lotes, los movimientos, el Kardex y el estado de recepción.

#### Scenario: Varias partidas exceden la capacidad de destino

- **WHEN** la cantidad total para un producto y variante excede las unidades adicionales que caben en el destino
- **THEN** el servidor SHALL devolver `409` con la identificación de la partida, el almacén y la capacidad disponible antes de la operación. El formulario SHALL conservar los datos de la solicitud para su corrección

#### Scenario: Transferir o recibir hasta el límite exacto

- **WHEN** las unidades ingresadas caben exactamente en el saldo de destino
- **THEN** el sistema SHALL registrar la operación y sus saldos si se cumplen las demás reglas de inventario

#### Scenario: El aviso de recepción queda fuera del área visible

- **WHEN** la recepción se rechaza y el mensaje queda fuera de la pantalla
- **THEN** el formulario SHALL llevar el aviso al área visible y conservar la cantidad para corregirla

#### Scenario: Lote histórico con saldo al límite

- **WHEN** el saldo de la posición admite la cantidad pero el lote seleccionado la rechaza por su límite
- **THEN** el servidor SHALL devolver `409`, identificar el lote y conservar los datos de la operación

#### Scenario: Partidas de la misma variante con UUID de distinta escritura

- **WHEN** varias partidas de una misma posición escriben sus UUID con distintas combinaciones de mayúsculas y minúsculas
- **THEN** el servidor sumará todas sus cantidades para verificar la capacidad del destino y devolverá el mismo conflicto de capacidad si se supera

### Requirement: Consulta de partidas del movimiento

El detalle de un movimiento SHALL ofrecer filtros de producto y lote con opciones de las partidas del movimiento completo. Los nombres y números SHALL incluir el SKU correspondiente cuando esté disponible para facilitar la identificación. El orden por producto y lote SHALL usar los nombres y números que muestra la tabla. La tabla SHALL distinguir un costo unitario cero de un costo ausente.

#### Scenario: Filtros a través de páginas

- **WHEN** una persona con permiso de lectura abre un movimiento con varias páginas de partidas o aplica un filtro
- **THEN** las opciones SHALL incluir productos y lotes de las partidas de ese movimiento en cualquier página y excluir los que solo aparecen en otros movimientos o en el catálogo

#### Scenario: Etiquetas largas en pantallas estrechas

- **WHEN** el nombre o número con su SKU supera el ancho de un selector
- **THEN** la opción SHALL ocupar las líneas necesarias para que se pueda leer completa y localizar por el texto visible

#### Scenario: Orden visible y exportación

- **WHEN** se ordenan las partidas por producto o lote
- **THEN** la tabla y la exportación de todos los resultados SHALL ordenar por el nombre del producto o el número del lote, con un desempate estable para paginar

#### Scenario: Costo unitario histórico

- **WHEN** una partida tiene costo cero y otra tiene costo ausente
- **THEN** la primera SHALL mostrar un importe de cero soles y la segunda SHALL mostrar un guion

#### Scenario: Límites de lectura

- **WHEN** se solicita un movimiento de otra empresa, falta permiso de lectura o una partida histórica apunta a datos de otra empresa
- **THEN** el sistema MUST aplicar los límites de permiso y empresa en el servidor y excluir las relaciones ajenas de las opciones

#### Scenario: Variantes con el mismo nombre

- **WHEN** dos partidas muestran variantes con el mismo nombre
- **THEN** la tabla y su CSV SHALL distinguirlas por el SKU registrado de cada variante. Una relación fuera del producto o la empresa autorizados MUST dejar vacío su SKU.

### Requirement: Confirmación de transferencias iniciadas desde stock

Una transferencia confirmada SHALL exponer el movimiento registrado y mostrar una confirmación hasta cerrar la hoja. Los enlaces MUST respetar el permiso de lectura. La API SHALL deduplicar envíos con una clave de reintento por empresa y persona. La hoja MUST reutilizar la clave y los datos ante un resultado incierto.

#### Scenario: Transferencia confirmada

- **WHEN** la API confirma un traslado entre almacenes
- **THEN** la API SHALL devolver `204` con la ubicación del movimiento. La hoja SHALL mostrar la cantidad transferida y los almacenes cuando sus nombres estén disponibles. La persona autorizada SHALL poder abrir el detalle del movimiento.

#### Scenario: Resultado sin confirmar

- **WHEN** se pierde la respuesta o falla el servidor y la interfaz no puede confirmar el resultado
- **THEN** la hoja SHALL conservar la solicitud, ofrecer el reintento de los mismos datos y mostrar un enlace al historial filtrado si la persona tiene permiso. La solicitud SHALL poder recuperarse al reabrir la hoja en la misma pestaña si el almacenamiento está disponible.

#### Scenario: Reenvío de una transferencia registrada

- **WHEN** llegan varias copias de la misma transferencia con la misma clave, incluida una repetición con saldo actual insuficiente
- **THEN** la API SHALL devolver la ubicación del mismo movimiento a todas las solicitudes autorizadas que se completen. El stock, los lotes y el kardex MUST actualizarse una sola vez.

#### Scenario: Reutilización de una clave con datos distintos

- **WHEN** la misma persona reutiliza una clave registrada en su empresa con una cantidad, posición o almacén distinto
- **THEN** la API MUST devolver un conflicto sin registrar otro traslado ni modificar existencias, lotes o kardex.

#### Scenario: Compatibilidad sin clave

- **WHEN** un cliente autorizado envía una transferencia válida sin clave
- **THEN** la API SHALL registrarla con las validaciones habituales y devolver la ubicación del movimiento.

### Requirement: Confirmación y reintentos del registro de movimientos

El registro general de movimientos SHALL aceptar una clave de reintento opcional por empresa y persona. Una solicitud repetida con la misma clave y datos MUST confirmar el movimiento original. La hoja MUST conservar y reutilizar la solicitud mientras su resultado sea incierto. Todas las solicitudes MUST cumplir la autorización habitual.

#### Scenario: Registro confirmado

- **WHEN** la API confirma una entrada, salida o transferencia manual
- **THEN** SHALL devolver `201` con el movimiento. La hoja SHALL mantener una confirmación con enlace a ese movimiento mientras siga abierta.

#### Scenario: Reintento de un registro ya guardado

- **WHEN** se repite una solicitud autorizada con la misma clave y los mismos datos, incluso en paralelo o tras un cambio de saldo
- **THEN** la API SHALL devolver el mismo movimiento. El stock, los lotes y el kardex MUST reflejar una sola operación.

#### Scenario: Datos distintos para la misma clave

- **WHEN** la misma persona reutiliza una clave confirmada en la empresa con datos diferentes
- **THEN** la API MUST devolver `409` sin cambiar movimientos, stock, lotes ni kardex.

#### Scenario: Recuperación de una respuesta perdida

- **WHEN** la interfaz pierde la respuesta o recibe un resultado incierto
- **THEN** SHALL mostrar el contexto del movimiento pendiente y permitir reenviar el cuerpo original. Si el almacenamiento está disponible, SHALL conservar esa opción al recargar la misma pestaña.

#### Scenario: Rechazo definitivo

- **WHEN** la API rechaza el registro de forma definitiva
- **THEN** la hoja SHALL devolver el formulario con los datos del registro para corregirlo.

#### Scenario: Registro sin clave

- **WHEN** un cliente autorizado envía un registro válido sin clave
- **THEN** la API SHALL procesar la solicitud según las validaciones vigentes.

#### Scenario: Repetir un movimiento con otra escritura de los UUID

- **WHEN** se repite con la misma clave un movimiento cuya huella se calculó con UUID normalizados y el único cambio en las referencias es su escritura en mayúsculas o minúsculas
- **THEN** el servidor devolverá el movimiento original sin repetir efectos. Los registros de huellas anteriores seguirán admitiendo el reenvío de su solicitud original

### Requirement: Identificación de variantes en Control de stock

Control de stock SHALL mostrar el SKU de la variante además del SKU del producto e incluir ambos en sus CSV. El filtro por SKU de variante MUST respetar la empresa y el alcance por producto o posición de stock.

#### Scenario: Variantes con el mismo nombre

- **WHEN** una consulta reúne posiciones de variantes homónimas del mismo producto
- **THEN** la tabla y el CSV SHALL identificarlas mediante sus distintos SKU de variante.

#### Scenario: Filtrar un SKU

- **WHEN** una persona busca un SKU de variante con los filtros básicos o avanzados
- **THEN** la tabla, la paginación y el CSV de resultados MUST usar el mismo filtro. Los operadores de contiene SHALL tratar los caracteres del SKU como texto literal.

### Requirement: Costo de partida e importes aplicados

La tabla y su CSV SHALL distinguir el costo unitario guardado de la partida del costo unitario y total aplicados en el Kardex. Los importes aplicados MUST requerir permiso de lectura de Kardex y corresponder a un único asiento de origen en salidas y transferencias, o de destino en entradas. El servidor MUST conservar los importes exactos en céntimos y las valoraciones históricas.

#### Scenario: Transferencia con costo aplicado distinto del costo de partida

- **WHEN** se consulta una transferencia autorizada cuya partida tiene un costo guardado distinto del aplicado
- **THEN** la tabla y el CSV mostrarán ambos según sus etiquetas, y tomarán el importe total del asiento de origen una sola vez

#### Scenario: Costo ausente o cero

- **WHEN** se registra una partida sin costo unitario o con un costo unitario explícito de cero
- **THEN** la partida conservará respectivamente un valor ausente o un cero, y el Kardex mantendrá las reglas de valoración vigentes. El detalle y la exportación distinguirán ambos casos y conservarán el valor de las partidas anteriores

#### Scenario: Asiento ausente o ambiguo

- **WHEN** la partida no tiene un único asiento compatible con su empresa, referencias, posición y cantidad
- **THEN** la tabla y el CSV dejarán ausentes los importes aplicados y conservarán la partida

#### Scenario: Consulta de partidas sin permiso de Kardex

- **WHEN** una persona con acceso al detalle carece del permiso de lectura de Kardex
- **THEN** la interfaz y las exportaciones mostrarán su costo de partida y el servidor no entregará los importes aplicados

### Requirement: Actualización de valores compartidos con la variante estándar

Al editar un producto que conserva el modo simple y tiene una sola variante llamada «Estándar» sin opciones, el servicio SHALL actualizar los campos de SKU y precios que coincidían con el producto anterior. MUST conservar los valores distintos y la identidad de la variante. El guardado SHALL ser atómico con la auditoría del producto.

#### Scenario: Cambiar los valores compartidos de un producto simple

- **WHEN** una persona guarda cambios de SKU o precios compartidos con «Estándar»
- **THEN** inventario y compras SHALL consultar los cambios en la misma variante. Las cantidades y los importes de las operaciones registradas SHALL conservarse.

#### Scenario: Variante con precio propio o conjunto de variantes comerciales

- **WHEN** una variante tiene un valor diferente al anterior del producto, o el producto tiene variantes comerciales o varias variantes
- **THEN** el servicio SHALL conservar esos valores. El formulario SHALL explicar cómo revisar los valores propios en la ficha.

#### Scenario: Nuevo SKU en uso por otra variante

- **WHEN** el cambio de un SKU compartido coincide con el de otra variante de la empresa
- **THEN** el servidor SHALL devolver un conflicto y conservar el producto, la variante y la auditoría previos.

### Requirement: Edición de los datos y el responsable de un almacén

El alta y la edición SHALL usar las mismas reglas de validación. El servidor SHALL exigir un nombre con contenido después de recortar espacios y SHALL interpretar los datos de ubicación vacíos como nulos. Una asignación nueva SHALL exigir una cuenta y una membresía activas de la misma empresa. Una asignación ya guardada SHALL poder mantenerse o retirarse cuando el responsable deje de estar disponible.

#### Scenario: Nombre vacío después de recortar espacios

- **WHEN** una persona intenta guardar un almacén con un nombre compuesto solo por espacios
- **THEN** el formulario SHALL anunciar el error junto al nombre y enfocar el campo
- **AND** el servidor SHALL rechazar una solicitud equivalente sin persistir cambios

#### Scenario: Editar con el responsable anterior no disponible

- **WHEN** una persona abre un almacén cuyo responsable guardado ya no reúne los requisitos
- **THEN** el formulario SHALL indicar que el responsable no está disponible y permitir guardar otros datos conservando, reemplazando o retirando la asignación
- **AND** el servidor SHALL rechazar una asignación nueva a ese responsable mientras siga inactivo

#### Scenario: El responsable seleccionado se desactiva antes de guardar

- **WHEN** el servidor rechaza una nueva asignación porque el responsable dejó de estar disponible
- **THEN** la hoja SHALL anunciar el rechazo y conservar el resto del borrador para corregirlo y reintentar

#### Scenario: Editar una fila distinta después de cancelar

- **WHEN** una persona descarta un borrador y abre la edición de otra fila
- **THEN** la hoja SHALL cargar los valores guardados del almacén seleccionado

#### Scenario: Edición en una pantalla estrecha

- **WHEN** la persona crea o edita un almacén en una pantalla estrecha
- **THEN** todos los campos SHALL tener etiquetas asociadas y las acciones principales SHALL permanecer disponibles al desplazar los campos

### Requirement: Integridad y edición de la jerarquía de categorías

Una asignación nueva de categoría padre MUST corresponder a una categoría activa de la misma empresa con una cadena que llegue a una raíz. La asignación MUST impedir ciclos incluso en ediciones simultáneas. Al editar, omitir el padre o las etiquetas SHALL conservar el valor guardado. Un padre nulo SHALL dejar la categoría sin padre y un arreglo vacío o un valor nulo de etiquetas SHALL retirar las asignaciones.

#### Scenario: Seleccionar una categoría padre

- **WHEN** se crea o se edita una categoría
- **THEN** el selector SHALL permitir elegir una categoría elegible o dejarla sin padre
- **AND** SHALL excluir la categoría editada y todas sus subcategorías, incluidas las que pasan por un ancestro intermedio inactivo

#### Scenario: Guardar una relación que formaría un ciclo

- **WHEN** una solicitud individual o dos solicitudes simultáneas intentan guardar un ciclo
- **THEN** el servidor MUST rechazar la operación que cerraría el ciclo sin persistir sus cambios

#### Scenario: Editar una categoría con una relación anterior no disponible

- **WHEN** el padre guardado está inactivo o pertenece a una jerarquía anterior inválida
- **THEN** la hoja SHALL indicar que esa relación ya no se puede elegir, permitir conservarla al editar otros campos y ofrecer una opción para corregirla

#### Scenario: Cambiar de fila después de cancelar

- **WHEN** se descarta una edición y se abre otra categoría
- **THEN** la hoja SHALL mostrar los datos de la nueva fila y mantener disponibles los controles de guardado y cancelación en móvil

#### Scenario: Validación y recuperación del guardado

- **WHEN** se envía un nombre que queda vacío después de recortar espacios o el servidor rechaza la asignación seleccionada
- **THEN** el sistema SHALL explicar qué debe corregirse y conservar los datos del formulario

### Requirement: Conservación de unidades de medida asignadas

Una unidad de medida asignada a un producto MUST conservarse al solicitar su baja. La baja múltiple MUST validar toda la selección antes de eliminar y MUST ser atómica. Las nuevas asignaciones de producto MUST usar una unidad activa de la empresa. Una asignación previa SHALL conservarse al editar el producto sin cambiarla.

#### Scenario: Eliminar una unidad asignada

- **WHEN** la selección incluye una unidad asignada a un producto activo o inactivo
- **THEN** el servidor MUST conservar todas las unidades y asignaciones de la selección
- **AND** el diálogo SHALL explicar el conflicto e indicar cómo desactivar la unidad

#### Scenario: Asignar y eliminar de forma simultánea

- **WHEN** se guarda una asignación nueva mientras se solicita la baja de esa unidad
- **THEN** el servidor MUST conservar la unidad si confirma primero la asignación o MUST rechazar la asignación si confirma primero la baja

#### Scenario: Editar un producto con unidad inactiva

- **WHEN** un producto conserva una unidad que se desactivó después de asignarla
- **THEN** el formulario SHALL mostrar la unidad anterior y permitir conservarla, retirarla o reemplazarla por una activa
- **AND** el servidor MUST rechazar una asignación nueva a una unidad inactiva

#### Scenario: Guardar una unidad sin nombre o abreviación válidos

- **WHEN** el nombre o la abreviación queda vacío al recortar espacios, o coincide con una unidad existente de la empresa
- **THEN** el servidor SHALL impedir el guardado y la interfaz SHALL explicar qué dato debe corregirse

#### Scenario: Abrir una unidad después de cancelar otra edición

- **WHEN** se cancela un borrador de unidad y luego se edita otra fila
- **THEN** la hoja SHALL abrirse con los datos de la fila seleccionada y conservar las acciones visibles en móvil
- **AND** al cerrar la hoja SHALL quedar disponible la selección de filas mediante teclado y puntero

### Requirement: Verificación del resultado de un traslado desde stock

Una respuesta de traslado con clave SHALL identificar la clave de la solicitud autorizada y validada. La hoja MUST confirmar el registro solo si recibe `204`, la misma clave y la ubicación válida de un movimiento. Una respuesta que no permite comprobar el resultado MUST conservar la solicitud pendiente.

#### Scenario: Confirmación incompleta o rechazo previo al servicio

- **WHEN** se recibe una respuesta de éxito con estado, clave o ubicación incompatibles, o un rechazo previo a la consulta de la clave
- **THEN** la hoja SHALL conservar los datos y la clave de la solicitud y ofrecer un reintento

#### Scenario: El servicio confirma un rechazo para la misma clave

- **WHEN** el servicio rechaza el traslado para la misma clave con una respuesta de validación o conflicto
- **THEN** la hoja SHALL conservar los campos editables y actualizar la disponibilidad antes de permitir otro envío, que usará una clave nueva
- **AND** si la cantidad supera el saldo actualizado, SHALL mostrar el límite junto al campo y bloquear el envío hasta corregirlo

### Requirement: Continuidad de las acciones en Control de stock

Al cerrar una hoja de ajuste o traslado, la interfaz SHALL devolver el foco al control que la abrió si continúa presente y mantener disponible la tabla para teclado y puntero.

#### Scenario: Cerrar una operación y abrir otra en la misma posición

- **WHEN** se cierra una hoja desde Control de stock
- **THEN** la persona SHALL poder abrir otra acción de stock sin recargar la página

### Requirement: Confirmación recuperable de un ajuste de stock

El ajuste iniciado desde la hoja SHALL incluir una clave de la empresa y el usuario. La confirmación SHALL grabarse en la misma transacción que el stock, los movimientos, el kardex y los eventos de auditoría que correspondan.

#### Scenario: Se pierde la confirmación

- **WHEN** se pierde la respuesta o la hoja recibe una confirmación incompatible con la clave
- **THEN** la hoja SHALL conservar la posición y las cantidades para reintentar la misma solicitud, incluso al volver a abrirla en la misma pestaña con almacenamiento disponible

#### Scenario: Reintento de un ajuste ya guardado

- **WHEN** vuelve a llegar un ajuste confirmado con la misma clave y contenido
- **THEN** el servidor SHALL confirmar el ajuste original sin actualizar el saldo vigente ni añadir otro movimiento, asiento o evento

#### Scenario: Cambió el saldo antes de guardar

- **WHEN** el ajuste aún no se ha aplicado y el servicio confirma que cambió el saldo de referencia
- **THEN** la hoja SHALL permitir revisar el nuevo saldo manteniendo los valores editados. Una nueva confirmación SHALL usar otra clave

### Requirement: Comprobación de la respuesta del registro manual

La API SHALL identificar la clave de la solicitud de movimiento validada y autorizada. La hoja MUST confirmar el registro solo al recibir `201`, la misma clave y un identificador válido de movimiento.

#### Scenario: Respuesta sin confirmación verificable

- **WHEN** la respuesta tiene otro estado de éxito, carece de la clave solicitada o contiene un identificador inválido
- **THEN** la hoja SHALL conservar la solicitud original y permitir reintentar sin perder el foco durante la consulta. Al cerrar la hoja, el foco SHALL volver a la acción de origen.

#### Scenario: Rechazo de dominio

- **WHEN** la API devuelve `400` o `409` con la clave original para un rechazo definitivo
- **THEN** la hoja SHALL devolver el formulario con sus valores para corregirlos. Si falta la clave o no coincide, la solicitud SHALL seguir pendiente.

#### Scenario: Cliente sin clave

- **WHEN** una solicitud autorizada se envía sin clave y se registra el movimiento
- **THEN** la API SHALL devolver `201` con el movimiento registrado.

### Requirement: Baja atómica de categorías

La API MUST comprobar el permiso de baja y limitar la operación a la empresa activa. La baja múltiple SHALL eliminar la selección completa y limpiar sus asociaciones de etiquetas en una sola transacción bajo el bloqueo de jerarquía.

#### Scenario: Una categoría de la selección ya no está disponible

- **WHEN** falta al menos una categoría de la selección en la empresa activa
- **THEN** la API SHALL devolver `409` y conservar las demás categorías, sus relaciones y sus asociaciones. El diálogo SHALL anunciar el conflicto y ofrecer «Actualizar lista» para revisar las filas visibles que permanecen seleccionadas.

#### Scenario: Eliminar una categoría con relaciones

- **WHEN** se confirma la baja de una categoría que tiene productos o subcategorías
- **THEN** los productos SHALL conservarse sin esa categoría y las subcategorías conservadas SHALL pasar al nivel raíz. El diálogo SHALL explicar estas consecuencias antes de confirmar.

#### Scenario: Solicitudes de baja con categorías en común

- **WHEN** dos bajas en lote coinciden en una categoría de la misma empresa
- **THEN** una operación SHALL completar su selección y la otra SHALL rechazar la suya sin eliminar las filas restantes.

### Requirement: Protección de la revisión editada del producto

La hoja de producto SHALL enviar la revisión del catálogo que abrió desde la ficha o el listado y los valores originales de los campos personalizados editados. El servidor SHALL comprobarlos bajo el bloqueo del producto de la empresa activa. MUST avanzar la revisión al modificar el producto o sus etiquetas. Una revisión enviada MUST ser una fecha ISO con milisegundos. Las solicitudes existentes pueden omitir estas comprobaciones.

#### Scenario: Dos personas guardan la misma revisión

- **WHEN** dos personas envían ediciones basadas en la misma revisión y la primera que se guarda cambia los datos de catálogo del producto o sus etiquetas
- **THEN** el otro guardado SHALL recibir HTTP 409 sin cambiar el producto, su variante estándar, sus etiquetas, sus campos personalizados ni su auditoría.

#### Scenario: Editar valores personalizados de forma simultánea

- **WHEN** un guardado solo cambia el valor de un campo personalizado
- **THEN** otras hojas SHALL poder guardar sus ediciones si dejaron intacto ese campo. Si intentan modificar ese campo desde un valor anterior, SHALL recibir HTTP 409 y conservar el borrador.

#### Scenario: Continuar después de un conflicto

- **WHEN** la hoja recibe un conflicto por revisión desactualizada
- **THEN** SHALL conservar los valores editados, anunciar el conflicto y ofrecer abrir la ficha guardada en otra pestaña. El formulario MUST impedir otro envío de la revisión rechazada.

#### Scenario: Guardar mediante un cliente existente

- **WHEN** una solicitud anterior omite la revisión y guarda un producto autorizado
- **THEN** el servidor SHALL guardar el cambio con las reglas de catálogo existentes y avanzar la revisión si cambian los datos del producto o sus etiquetas.

### Requirement: Control de revisión al editar una variante

La hoja de edición de variantes SHALL guardar con la revisión que mostró al abrirse. La API MUST comprobar el permiso, la empresa y la revisión dentro de la operación de guardado. La edición directa y la sincronización de valores compartidos que cambie Estándar SHALL avanzar la revisión. La API SHALL conservar compatibilidad con solicitudes anteriores que omiten la revisión.

#### Scenario: Guardar dos ediciones de la misma revisión

- **WHEN** dos solicitudes autorizadas envían la misma revisión inicial para guardar datos u opciones de una variante de su empresa
- **THEN** la primera en adquirir el bloqueo SHALL poder aplicar sus datos y opciones y la otra SHALL recibir HTTP 409 sin revertirlos.

#### Scenario: Editar Estándar después de que cambien los precios del producto

- **WHEN** se guardan datos compartidos de Estándar desde el producto y un formulario de variante intenta guardar con una revisión anterior
- **THEN** el servidor SHALL rechazar ese guardado y conservar el SKU, los precios, las opciones y la identidad de la variante.

#### Scenario: Recuperar el formulario con el teclado

- **WHEN** la hoja recibe un conflicto de revisión
- **THEN** SHALL conservar los cambios del formulario, impedir reenviar esa revisión y ofrecer un enlace a la sección Variantes en otra pestaña. Si «Guardar» tiene el foco, el enlace SHALL recibirlo.
- **AND** a 320 px la hoja SHALL ocupar el ancho disponible y permitir leer el aviso y el enlace sin desplazamiento horizontal.

### Requirement: Conservación de los valores al guardar una opción

Las hojas de alta y edición SHALL incorporar al guardar un valor escrito en el campo, recortando espacios y conservando una sola copia si ya está en la lista. Los controles para agregar o quitar valores SHALL tener nombres accesibles. El formulario SHALL permitir leer los valores y mensajes y acceder a sus acciones a 320 px sin desplazamiento horizontal.

#### Scenario: Guardar con un valor pendiente de incorporar

- **WHEN** la persona guarda mientras tiene texto en «Nuevo valor»
- **THEN** el formulario SHALL enviar ese valor junto con los demás y SHALL conservarlo en el borrador si falla el guardado.

#### Scenario: Quitar un valor referido por una variante

- **WHEN** se intenta quitar un valor que aún tiene una referencia de variante
- **THEN** el servidor SHALL conservar la opción, sus valores y referencias. La hoja SHALL indicar los valores afectados y permitir corregir el borrador y volver a guardar.

### Requirement: Control de revisión al editar una opción

La hoja de edición SHALL enviar la revisión de la opción que se mostró al abrirse. La API MUST verificar el permiso y la empresa antes de guardar y SHALL comprobar la revisión y cambiarla dentro de la transacción. La API SHALL aceptar las solicitudes anteriores que omiten la revisión.

#### Scenario: Guardar dos listas distintas desde una misma revisión

- **WHEN** dos solicitudes autorizadas intentan guardar nombres o valores distintos de la misma opción con la misma revisión inicial
- **THEN** el primer guardado en adquirir el bloqueo SHALL poder aplicar los cambios y el segundo SHALL recibir HTTP 409 sin revertir ni recrear los valores guardados.

#### Scenario: Comparar la opción guardada con el borrador

- **WHEN** la hoja recibe un conflicto de revisión
- **THEN** SHALL conservar el borrador, impedir reenviar la revisión rechazada y ofrecer abrir la sección Opciones en otra pestaña. Si «Guardar» tiene el foco, el enlace SHALL recibirlo.

### Requirement: Opciones con nombres y valores utilizables

El alta y la edición MUST validar el nombre después de recortar espacios y rechazar valores repetidos después de recortarlos. El alta MUST rechazar un valor vacío. La edición SHALL aceptar conservar un valor vacío de esa opción guardado anteriormente con su identidad y sus referencias. La API MUST verificar el permiso y la empresa antes de persistir cambios.

#### Scenario: Contenido vacío o repetido

- **WHEN** una persona intenta guardar un nombre compuesto por espacios o enviar valores nuevos vacíos o repetidos
- **THEN** la API SHALL rechazar la solicitud y SHALL conservar los datos anteriores. La hoja SHALL mostrar el error y permitir corregir el borrador.

#### Scenario: Nombre ya usado en el mismo producto

- **WHEN** el nombre recortado coincide con otra opción de ese producto
- **THEN** la API SHALL devolver HTTP 409. La hoja SHALL indicar que el nombre está en uso y conservar los datos ingresados.

#### Scenario: Editar una opción anterior que contiene un valor vacío

- **WHEN** la opción ya tiene un valor vacío, incluso si una variante lo usa
- **THEN** el listado y los formularios SHALL identificarlo y la persona SHALL poder guardar otros datos conservando ese valor y sus asociaciones.

#### Scenario: Generar con valores vacíos anteriores

- **WHEN** la configuración incluye valores vacíos ya guardados
- **THEN** la vista previa SHALL omitir esos valores e informar de la omisión. Si una opción queda sin valores utilizables, SHALL explicar dónde corregirla e impedir generar.
- **AND** una solicitud de generación colectiva que referencia un valor vacío SHALL rechazarse sin crear ninguna variante del lote.

### Requirement: Recuperación de almacenes no disponibles en movimientos y traslados

El servidor MUST validar en la transacción que los almacenes de la operación pertenecen a la empresa activa. Para una referencia que ya no está disponible, SHALL devolver HTTP 409 e identificar si corresponde al origen o al destino. Una referencia ajena SHALL recibir la misma respuesta que una ausente, sin exponer datos de otra empresa.

#### Scenario: El destino se elimina mientras se prepara la operación

- **WHEN** el destino desaparece al preparar una entrada o un traslado desde Movimientos o Control de stock
- **THEN** el servidor SHALL conservar los movimientos, las existencias, las reservas, los lotes y el Kardex anteriores. Ante el rechazo confirmado, la hoja SHALL conservar el borrador, mostrar el aviso junto al destino y enfocar el selector.

#### Scenario: Un origen deja de estar disponible

- **WHEN** el origen seleccionado desaparece antes de que se registre el movimiento
- **THEN** la hoja SHALL identificar el origen y permitir sustituirlo. Un origen inactivo que todavía tenga existencias se SHALL poder usar conforme a las reglas vigentes.

#### Scenario: Confirmar la ubicación corregida

- **WHEN** una selección ya se conoce como no disponible o el usuario elige un reemplazo válido
- **THEN** la hoja SHALL impedir enviar la selección inválida y SHALL permitir confirmar el borrador corregido con una nueva clave. Una respuesta sin la clave esperada SHALL conservar el flujo existente de confirmación pendiente.

### Requirement: Recuperación de partidas con referencias de catálogo no disponibles

El servicio MUST comprobar en la transacción que el producto y la variante de cada partida pertenecen a la empresa activa y corresponden entre sí. SHALL responder con un conflicto que permita identificar la referencia rechazada si desapareció o si su estado impide la operación. La respuesta a una referencia ajena MUST ser la misma que a una referencia ausente.

#### Scenario: Un producto o una variante se desactiva durante una entrada

- **WHEN** se registra una entrada por compra o devolución con una partida cuyo producto o variante acaba de desactivarse
- **THEN** el servidor SHALL conservar los movimientos, el stock, las reservas, los lotes y el Kardex anteriores. La hoja SHALL indicar el campo afectado, dar el foco al selector que permita corregirlo y bloquear el envío mientras permanezca la selección inválida.

#### Scenario: Una referencia desaparece durante la preparación

- **WHEN** se elimina la variante elegida o el producto deja de estar disponible antes del registro
- **THEN** la hoja SHALL conservar el resto del borrador y permitir reemplazar o quitar la partida. Elegir otro producto o variante SHALL conservar la cantidad y limpiar el lote y el costo asociados a la referencia anterior.

#### Scenario: Corrección del rechazo confirmado

- **WHEN** la persona corrige la selección y vuelve a registrar el borrador
- **THEN** la hoja SHALL enviar la operación corregida con una clave nueva. Si falta confirmar la respuesta original, SHALL mantener el flujo de reintento con la misma solicitud.

#### Scenario: Una operación admite un artículo inactivo

- **WHEN** la operación corresponde a un ajuste o a un retiro permitido de existencias
- **THEN** la inactividad de la referencia SHALL respetar las reglas vigentes de la operación.

### Requirement: Identificación de posiciones de stock con referencias inválidas

Control de stock SHALL identificar una posición histórica cuando su producto, variante o almacén no se puede comprobar en la empresa. La fila SHALL mantener sus cantidades y las referencias autorizadas. Las acciones de la posición SHALL omitirse mientras sus referencias sean inválidas.

#### Scenario: Revisar el stock enlazado desde el diagnóstico

- **WHEN** una persona abre una posición histórica con referencias inválidas
- **THEN** Control de stock SHALL mostrar el aviso de revisión, el saldo y las referencias verificables, con el menú de esa fila ausente.

#### Scenario: Posición válida con una referencia inactiva

- **WHEN** la posición pertenece a la empresa y sus referencias se pueden comprobar aunque estén inactivas
- **THEN** sus acciones SHALL conservar las reglas de inventario y los permisos vigentes.

### Requirement: Elegibilidad del ajuste directo desde una posición de stock

Control de stock SHALL ofrecer el ajuste directo por fila únicamente para una posición con referencias válidas, sin seguimiento por lotes y con permiso de ajuste.

#### Scenario: Posición sin seguimiento por lotes

- **WHEN** una persona con permiso para ajustar abre el menú de una posición válida sin seguimiento por lotes
- **THEN** la fila SHALL ofrecer «Ajustar».

#### Scenario: Posición con seguimiento por lotes

- **WHEN** una persona con permiso para ajustar consulta una posición con seguimiento por lotes
- **THEN** la fila SHALL omitir «Ajustar», conservar las demás acciones autorizadas y omitir el menú si carece de acciones disponibles.

### Requirement: Recuperación de opciones de almacén

Los formularios de movimiento, ajuste, transferencia de stock y alta de lote con selección de posición SHALL distinguir una consulta de almacenes pendiente, fallida o vacía cuando carezcan de opciones. Una consulta fallida SHALL permitir volver a solicitar los almacenes dentro del borrador.

#### Scenario: Carga o ausencia de opciones

- **WHEN** la lista aún se está consultando o el servidor devuelve cero almacenes
- **THEN** el formulario SHALL informar del estado correspondiente y evitar abrir un selector vacío.

#### Scenario: Fallo temporal de consulta

- **WHEN** una consulta de almacenes falla y la persona vuelve a intentarla
- **THEN** el formulario SHALL conservar los datos ingresados y habilitar las opciones autorizadas cuando se recuperen.

### Requirement: Carga recuperable de opciones en el formulario de variantes

Las hojas de alta y edición de variantes SHALL distinguir una consulta pendiente, una consulta fallida y una respuesta sin opciones. Mientras no haya una consulta válida o la consulta haya fallado, MUST impedir el envío por botón o teclado.

#### Scenario: Recuperar una consulta fallida

- **WHEN** una persona escribe en la hoja y falla la consulta de opciones
- **THEN** la hoja SHALL mostrar el error y ofrecer un reintento desde la misma sección. Una respuesta válida SHALL habilitar el envío y mostrar las opciones devueltas sin perder los campos escritos.

#### Scenario: Producto sin opciones

- **WHEN** la consulta devuelve una lista vacía válida
- **THEN** la hoja SHALL permitir guardar con las reglas habituales del producto.

### Requirement: Disponibilidad de categorías y unidades en el formulario de producto

Cada selector SHALL distinguir una lista pendiente, una lista fallida y una lista válida. Si una referencia guardada falta en la lista de opciones activas, el selector SHALL identificarla por su nombre cuando esté disponible.

#### Scenario: Fallo al cargar una lista de referencias

- **WHEN** falla la consulta de categorías o de unidades de medida
- **THEN** la hoja SHALL explicar el fallo junto al selector afectado, ofrecer reintentar solo esa consulta y conservar la referencia seleccionada y los demás cambios del producto.

#### Scenario: Guardar otros campos durante una consulta fallida

- **WHEN** una persona guarda el producto dejando intactas la categoría y la unidad
- **THEN** la hoja SHALL permitir el guardado con las referencias previas y las validaciones habituales.

#### Scenario: Categoría desactivada después de asignarla

- **WHEN** una categoría guardada queda fuera de la lista activa
- **THEN** la hoja SHALL mostrar la referencia guardada y permitir conservarla, retirarla o elegir una categoría ofrecida por el selector.

### Requirement: Recuperación por teclado de la consulta de saldo

En ajustes, traslados y movimientos, la hoja SHALL conservar el borrador cuando falle una consulta de saldo y ofrecer reintentar.

#### Scenario: Reintentar la consulta con el teclado

- **WHEN** la persona activa «Reintentar consulta» después de un error de saldo
- **THEN** el foco SHALL pasar al mensaje de estado en la misma hoja. La hoja SHALL anunciar la carga y luego mostrar el saldo actualizado o el nuevo fallo.

### Requirement: Recuperación de un lote elegido en un movimiento

El formulario SHALL conservar el lote explícito y las cantidades al reintentar su consulta. Si la consulta sigue pendiente o falla, MUST impedir enviar esa selección explícita.

#### Scenario: Reintentar la consulta de un lote elegido

- **WHEN** falla la consulta de los lotes de una posición
- **THEN** la hoja SHALL mostrar el error junto al selector, conservar el nombre elegido si está disponible y ofrecer reintentar. El foco SHALL permanecer en el grupo del campo durante el reintento.

#### Scenario: El lote elegido deja de estar disponible

- **WHEN** la lista confirmada de la posición ya no incluye el lote elegido
- **THEN** la hoja SHALL identificar esa selección como no disponible y permitir reemplazarla sin perder la cantidad de la partida.

### Requirement: Recuperación de consultas dentro del selector de catálogo

El selector de catálogo SHALL distinguir consultas en curso, fallos y búsquedas sin coincidencias. SHALL permitir reintentar la consulta vigente y conservar el término ingresado.

#### Scenario: Falla la consulta de variantes de una partida

- **WHEN** se ha elegido un producto para un movimiento y falla la consulta de sus variantes
- **THEN** la hoja SHALL conservar el producto y los demás datos, permitir abrir el selector de variantes y ofrecer el reintento dentro de la búsqueda.

#### Scenario: Reintentar una búsqueda con teclado

- **WHEN** una persona reintenta la consulta de productos o variantes
- **THEN** el selector SHALL enfocar el buscador, indicar la espera y aplicar los resultados de la consulta vigente al terminar.

#### Scenario: Se comprueba de nuevo el producto elegido

- **WHEN** falla la comprobación del producto de una partida y la persona vuelve a intentarla
- **THEN** la hoja SHALL indicar la espera, conservar los datos y devolver el foco al selector del producto.
