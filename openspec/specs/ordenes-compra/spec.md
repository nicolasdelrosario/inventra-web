# Órdenes de compra Specification

## Purpose

Permite a una empresa preparar órdenes de compra, enviarlas al proveedor y registrar recepciones controladas, manteniendo un único efecto en existencias, lotes y kardex.

## Requirements

### Requirement: Gestión aislada de órdenes de compra
El sistema SHALL permitir a usuarios autorizados crear y consultar órdenes y partidas de su empresa. Cada orden SHALL asociar proveedor y almacén. Cada partida SHALL identificar producto, una variante existente de ese producto, cantidad ordenada y costo unitario en céntimos. Los estados válidos son `draft`, `sent`, `partial`, `received` y `cancelled`.

#### Scenario: Acceso a órdenes de otra empresa
- **WHEN** un usuario consulta o modifica una orden que pertenece a otra empresa
- **THEN** el servidor SHALL denegar la operación sin revelar datos de la orden

#### Scenario: Crear orden borrador
- **WHEN** un usuario con permiso crea una orden con referencias pertenecientes a su empresa
- **THEN** el sistema SHALL persistirla en estado `draft` con sus partidas y cantidades válidas

#### Scenario: Partida sin variante existente
- **WHEN** una partida no identifica una variante existente del producto en la empresa activa
- **THEN** el sistema SHALL rechazarla antes de persistir la orden o modificar inventario

#### Scenario: Editar o cancelar borrador
- **WHEN** un usuario autorizado modifica o cancela una orden `draft`
- **THEN** el sistema SHALL aplicar el cambio y, al cancelarla, pasarla a `cancelled`

#### Scenario: Registrar una recepción de una orden enviada
- **WHEN** un usuario autorizado registra una recepción válida para una orden `sent`
- **THEN** el sistema SHALL permitir la recepción según las reglas de inventario y cantidades pendientes

#### Scenario: Mutar orden posterior al borrador
- **WHEN** se intenta editar o cancelar una orden `sent`, `partial`, `received` o `cancelled`
- **THEN** el sistema SHALL rechazar la transición y conservar orden, recepciones e inventario

### Requirement: Envío de orden al proveedor
El sistema SHALL permitir la transición de una orden elegible a `sent` como registro de que se envió al proveedor, sin implicar envío automático de correo ni integración externa.

#### Scenario: Enviar orden
- **WHEN** un usuario autorizado confirma el envío de una orden borrador
- **THEN** el sistema SHALL cambiar su estado a `sent` y conservar proveedor, almacén y partidas

### Requirement: Recepciones parciales y completas
El sistema SHALL acumular recepciones por partida sin permitir que la cantidad recibida acumulada exceda la ordenada. Cada recepción SHALL incluir una clave de idempotencia estable y un registro persistente de sus partidas. Una recepción aceptada SHALL generar una única operación de entrada de inventario, manteniendo coherencia de stock, lotes y kardex.

#### Scenario: Recepción parcial
- **WHEN** se registra una cantidad positiva inferior a la cantidad pendiente
- **THEN** el sistema SHALL actualizar el acumulado y el estado a `partial` sin exceder lo ordenado

#### Scenario: Recepción completa
- **WHEN** las recepciones acumuladas completan todas las partidas
- **THEN** el sistema SHALL marcar la orden `received` y reflejar una sola entrada por cantidad recibida en stock, lotes y kardex

#### Scenario: Sobre-recepción
- **WHEN** la recepción propuesta haría que una partida supere su cantidad ordenada
- **THEN** el sistema SHALL rechazarla sin modificar la orden ni el inventario

#### Scenario: Reintento concurrente de recepción
- **WHEN** se reintenta o compite concurrentemente el mismo registro de recepción
- **THEN** el sistema SHALL aplicar como máximo una vez el incremento de recibido y su operación de inventario

#### Scenario: Reintento con la misma clave y contenido
- **WHEN** se repite una recepción con la misma clave de idempotencia y el mismo contenido
- **THEN** el sistema SHALL devolver el resultado previamente registrado sin volver a incrementar cantidades ni inventario

#### Scenario: Reutilizar clave con contenido distinto
- **WHEN** se presenta una clave de idempotencia ya registrada con otra orden, partidas o cantidades diferentes
- **THEN** el sistema SHALL devolver `409` con código `PURCHASE_RECEIPT_KEY_REUSED` sin modificar la recepción ni el inventario

#### Scenario: Fracciones de recepción con distintas escrituras de un UUID

- **WHEN** dos fracciones indican la misma partida mediante UUID en mayúsculas y en minúsculas
- **THEN** el servidor sumará ambas cantidades para verificar el pendiente y registrará el total en esa partida si cabe

#### Scenario: Reintentar una recepción con otra escritura de los UUID

- **WHEN** una recepción confirmada se reenvía con la misma clave y los mismos datos, y solo varía la escritura de los UUID de la orden, las partidas o los lotes
- **THEN** el servidor devolverá la recepción guardada y el mismo movimiento sin duplicar cantidades

### Requirement: Autorización de órdenes de compra
El sistema SHALL autorizar las acciones en servidor con los permisos existentes: `READ_ORDER` para consultar, `CREATE_ORDER` para crear, `UPDATE_ORDER` para editar borradores, `APPROVE_ORDER` para enviar, `RECEIVE_ORDER` para recibir y `DELETE_ORDER` para cancelar borradores.

#### Scenario: Usuario sin permiso de recepción
- **WHEN** un usuario sin `RECEIVE_ORDER` intenta recibir una orden
- **THEN** el servidor SHALL denegar la operación sin cambiar orden ni inventario

### Requirement: Recuperación de una recepción pendiente
El formulario SHALL conservar las partidas y la clave en la misma pestaña hasta confirmar el registro o el rechazo. Para una clave sin recepción previa, la API SHALL devolver `409` sin cambiar el inventario si la orden cerró o el saldo es insuficiente. Para una solicitud validada y autorizada con clave UUID, la API SHALL identificar la orden y la clave en `x-inventra-purchase-receipt-request`.

#### Scenario: Primera solicitud rechazada por validación
- **WHEN** la primera solicitud de recepción recibe un `400` o `409` con la orden y la clave de la solicitud
- **THEN** el formulario SHALL anunciar el error y mantener los valores editables para una nueva solicitud.

#### Scenario: Recarga tras perder la respuesta
- **WHEN** la respuesta de recepción se pierde y se vuelve a abrir la orden en la misma pestaña con almacenamiento disponible
- **THEN** el formulario SHALL ofrecer la confirmación con las mismas partidas y clave de idempotencia, aunque la orden ya se haya completado, y SHALL reflejar el resultado sin duplicar el movimiento.

#### Scenario: Conflicto definitivo al reintentar
- **WHEN** un reintento recibe `400` o `409` con la orden y la clave de la solicitud
- **THEN** el formulario SHALL anunciar el motivo, actualizar el estado de la orden y permitir editar los datos recuperados si todavía quedan partidas elegibles. El siguiente envío SHALL usar una clave nueva.

#### Scenario: Reintento sin un resultado definitivo
- **WHEN** el servidor o la conexión no pueden confirmar el resultado de una recepción, la sesión cambió, el rechazo carece de la orden y la clave esperadas o el cuerpo de éxito no identifica la orden, la clave y el movimiento esperados
- **THEN** el formulario SHALL mantener las partidas y la clave para una confirmación posterior. El botón de confirmación SHALL conservar el foco mientras se realiza el envío.

#### Scenario: Confirmación con el movimiento registrado
- **WHEN** el servicio confirma una recepción inicial o un reintento con la orden, la clave y el movimiento correspondientes
- **THEN** el formulario SHALL anunciar el resultado, retirar la solicitud pendiente y enlazar el movimiento exacto si la sesión cuenta con `READ_MOVEMENT`.

#### Scenario: Cliente con clave de texto
- **WHEN** un cliente autorizado envía una recepción válida con una clave de texto no UUID
- **THEN** la API SHALL aplicar las mismas reglas de registro y reintento para esa clave.

### Requirement: Referencia de movimientos de recepción
El movimiento de cada recepción aceptada SHALL tener una referencia única que incluya el número de la orden y permita identificar la recepción de origen.

#### Scenario: Varias recepciones de una orden
- **WHEN** se registran recepciones distintas para completar una misma orden
- **THEN** cada operación SHALL conservar su referencia y reflejar sus cantidades una sola vez en existencias, lotes y kardex

### Requirement: Lotes elegibles y continuidad del borrador
El formulario SHALL ofrecer lotes del almacén de destino asociados con partidas pendientes y SHALL identificar cuándo falta un lote requerido. Al guardar un borrador nuevo SHALL abrir la orden creada. Ante un error de guardado SHALL preservar los datos editables y anunciar el resultado.

#### Scenario: No hay lotes para la variante pendiente
- **WHEN** una partida con gestión por lotes está pendiente y carece de un lote en el almacén de destino
- **THEN** el formulario SHALL indicar que hace falta registrar el lote y permitir trabajar con otras partidas elegibles

#### Scenario: Borrador guardado o rechazado
- **WHEN** una persona intenta guardar un borrador
- **THEN** la interfaz SHALL abrir el detalle al crear la orden o mantener los datos y mostrar el error si el servidor rechaza el guardado

### Requirement: Fecha prevista de calendario

La fecha prevista de una orden de compra SHALL representar el día elegido. El formulario y el detalle SHALL presentar ese mismo día independientemente de la zona horaria.

#### Scenario: Guardar una fecha prevista

- **WHEN** una persona elige una fecha prevista y abre la orden desde otra zona
- **THEN** el detalle y el formulario de edición muestran el día registrado

### Requirement: Reparto de una partida entre lotes
El formulario SHALL permitir distribuir una partida pendiente de un producto con gestión por lotes entre varios lotes elegibles del almacén de destino. El servidor SHALL verificar la suma por partida y registrar las cantidades por lote en un solo movimiento de entrada.

#### Scenario: Entrega repartida entre lotes
- **WHEN** una persona con permiso de recepción indica cantidades positivas en dos lotes elegibles de una misma partida
- **THEN** el formulario SHALL enviar ambas cantidades juntas. El servidor SHALL aplicar una sola recepción y registrar las cantidades correspondientes en stock, lotes y kardex.

#### Scenario: Total superior al saldo visible
- **WHEN** la suma indicada para una partida supera las unidades pendientes visibles
- **THEN** el formulario SHALL mostrar el total y el saldo, permitir corregir el reparto e impedir el envío mientras la suma exceda el saldo.

#### Scenario: Reintento con varios lotes
- **WHEN** se pierde la respuesta de una recepción repartida entre lotes
- **THEN** el formulario SHALL conservar todos los lotes, cantidades y la misma clave para el reintento. Al recargar, SHALL mostrar los números de lote elegidos aunque la orden ya esté completa. Si el servidor devuelve un conflicto definitivo y queda saldo, el formulario SHALL recuperar el reparto en filas editables.

### Requirement: Proveedor activo en borradores de compra
El servidor SHALL exigir un proveedor activo de la empresa al crear, editar o enviar un borrador. Si el proveedor asignado se desactivó, el formulario SHALL permitir elegir uno activo y SHALL indicar por qué el borrador no se puede enviar todavía.

#### Scenario: Crear o enviar con proveedor inactivo
- **WHEN** una operación intenta crear un borrador, guardarlo o enviarlo con un proveedor inactivo
- **THEN** el servidor SHALL rechazarla sin cambiar la orden ni sus partidas.

#### Scenario: Sustituir un proveedor inactivo
- **WHEN** una persona edita un borrador cuyo proveedor fue desactivado
- **THEN** el selector SHALL mostrar el nombre guardado, si está disponible, y señalar el campo como inválido. El formulario SHALL permitir guardar tras elegir un proveedor activo de la empresa. Si la persona descarta la sustitución, el selector SHALL volver a mostrar la referencia guardada.

#### Scenario: Desactivar después del envío
- **WHEN** el proveedor de una orden enviada se desactiva
- **THEN** la orden SHALL conservar el proveedor y admitir recepciones según su estado y cantidades pendientes.

### Requirement: Historial de recepciones en el detalle de la orden
El detalle SHALL mostrar las recepciones confirmadas de la orden y empresa activas, de la más reciente a la más antigua, con fecha y cantidades por partida. SHALL mostrar el lote registrado con permiso de lectura de lotes y enlazar el movimiento de inventario de la recepción con permiso de lectura de movimientos. El estado, el saldo por partida, los lotes elegibles y la página del historial SHALL corresponder a la misma vista de los datos.

#### Scenario: Consultar varias entregas de una orden
- **WHEN** una persona abre una orden con más de una recepción confirmada
- **THEN** la interfaz SHALL mostrar las entregas y las cantidades registradas en cada una, incluidos los repartos por lote autorizados

#### Scenario: Consultar una orden con muchas recepciones
- **WHEN** las recepciones no caben en una página del historial
- **THEN** la interfaz SHALL permitir navegar a las entregas anteriores y volver a las recientes

#### Scenario: Confirmar el resultado de un reintento
- **WHEN** se confirma el reintento de una recepción que ya se registró
- **THEN** el historial SHALL mostrar una sola entrada para esa recepción

#### Scenario: Registrar una entrega mientras otra persona abre el detalle
- **WHEN** se confirma una recepción entre las consultas que cargan el detalle de esa orden
- **THEN** el detalle SHALL presentar un saldo, unas opciones de lote y un historial compatibles entre sí. La siguiente carga SHALL incorporar la entrega confirmada y su efecto en las partidas de la orden.

#### Scenario: Confirmar una recepción con el detalle abierto
- **WHEN** la hoja confirma una recepción mientras se consulta el detalle
- **THEN** el encabezado, las cantidades de las partidas, las opciones de lote y la página de historial SHALL actualizarse en la misma lectura. El foco SHALL permanecer en la confirmación.

### Requirement: Consulta y alta separadas en órdenes de compra
El listado SHALL mostrar las órdenes de la empresa activa con su número, proveedor, fecha de creación y estado. SHALL permitir buscar por número o proveedor, filtrar por estado y navegar por páginas desde las órdenes más recientes. La acción de crear SHALL abrir un formulario autorizado con proveedores y almacenes. El catálogo de variantes SHALL consultarse al abrir o usar el selector de partidas.

#### Scenario: Buscar y filtrar el listado
- **WHEN** una persona aplica un término de búsqueda o elige un estado
- **THEN** el listado SHALL mostrar las órdenes autorizadas que coinciden y SHALL conservar los filtros en la URL al navegar entre páginas

#### Scenario: Consultar órdenes en móvil
- **WHEN** una persona abre el listado con una pantalla de 320 px
- **THEN** puede consultar la información y abrir una orden sin desplazamiento horizontal

#### Scenario: Iniciar una nueva orden
- **WHEN** una persona con permiso de creación activa la acción de nueva orden
- **THEN** el sistema SHALL cargar el formulario con proveedores y almacenes autorizados de la empresa activa, permitir usarlo a 320 px sin desplazamiento horizontal y abrir el detalle del borrador después de guardarlo

### Requirement: Referencias y costo claros en los borradores
El formulario de una nueva orden SHALL exigir la elección de proveedor, almacén y variante de cada partida. La elección de variante SHALL permitir buscar por producto, variante o SKU. El costo unitario SHALL mostrarse en soles en el formulario y el detalle, y SHALL conservarse como céntimos enteros en el servidor.

#### Scenario: Elegir referencias al preparar una orden
- **WHEN** se abre una nueva orden o se añade una partida
- **THEN** se SHALL pedir las referencias correspondientes antes de guardar, dejando en blanco las que aún no eligió la persona

#### Scenario: Encontrar una variante
- **WHEN** una persona busca un producto, variante o SKU en el selector de una partida
- **THEN** el selector SHALL mostrar hasta 20 coincidencias activas, priorizar un SKU exacto y permitir elegir una opción por teclado o puntero, incluso en móvil

#### Scenario: Alcance de las opciones del selector
- **WHEN** se buscan opciones o se intenta acceder a la consulta directamente
- **THEN** el servicio MUST mostrar solo variantes y productos activos de la empresa activa y MUST exigir permiso para crear o editar órdenes

#### Scenario: Consulta vacía o fallida al elegir una variante
- **WHEN** la búsqueda no encuentra variantes o la consulta falla
- **THEN** el selector SHALL distinguir los dos estados y permitir cambiar el término o reintentar conservando el borrador

#### Scenario: Guardar o corregir un costo
- **WHEN** una persona ingresa un costo en soles válido, incluido cero, o un importe fuera del rango permitido
- **THEN** el costo válido SHALL convertirse a los céntimos exactos y el importe inválido SHALL mostrar un error junto al campo sin enviar el borrador

#### Scenario: Editar un borrador existente
- **WHEN** una persona abre un borrador para editarlo
- **THEN** el formulario SHALL cargar las referencias y el importe guardado en soles, preservando la validación del proveedor activo. La variante guardada SHALL conservar su etiqueta aunque no esté entre las opciones de selección.

### Requirement: Corrección de los lotes de una recepción no registrada

Tras la comprobación de idempotencia, una recepción que apunta a un lote que ya no corresponde a la posición de la orden SHALL devolver un conflicto recuperable de lotes. La transacción SHALL conservar la orden, el inventario y el Kardex cuando esa solicitud se rechace. El formulario SHALL recuperar las cantidades y permitir elegir los lotes disponibles de la partida en una solicitud nueva.

#### Scenario: Se retira un lote antes de confirmar una recepción pendiente
- **WHEN** una recepción queda pendiente de confirmación y se reintenta con un lote retirado antes de su registro
- **THEN** el servidor SHALL responder `409` y, si aún hay saldo pendiente, el formulario SHALL permitir conservar la cantidad y elegir un lote disponible con una clave nueva

#### Scenario: Corregir un lote recuperado que ya no está disponible

- **WHEN** el formulario conserva una cantidad con un lote que ya no figura entre las opciones
- **THEN** la interfaz SHALL identificarlo como no disponible y mostrar el nombre anterior si lo conoce. MUST impedir volver a enviar esa cantidad hasta elegir un lote válido o dejarla en cero.

#### Scenario: Recibir los datos actualizados tras un rechazo confirmado

- **WHEN** la hoja recibe una vista nueva de la orden tras un rechazo confirmado
- **THEN** la hoja SHALL terminar el estado «Actualizando orden» y habilitar la edición del borrador con los datos actualizados.

### Requirement: Confirmación de cambios de estado del borrador

El detalle de un borrador SHALL pedir confirmación antes de registrar su envío o cancelarlo. SHALL presentar el registro del envío como constancia de un envío ya realizado y explicar que ambas acciones cierran la edición del borrador.

#### Scenario: Volver al borrador
- **WHEN** una persona vuelve al borrador desde la confirmación o cierra el diálogo con Escape
- **THEN** el detalle SHALL devolver el foco a la acción que abrió el diálogo y conservar el borrador sin solicitar un cambio de estado

#### Scenario: Confirmar una transición autorizada
- **WHEN** una persona con el permiso correspondiente confirma la acción
- **THEN** el detalle SHALL solicitar el cambio una vez, bloquear las demás transiciones mientras se actualiza y mostrar el estado que devuelve el servidor

#### Scenario: Revisar la confirmación en móvil
- **WHEN** una persona abre cualquiera de las confirmaciones con una pantalla de 320 px
- **THEN** SHALL poder leer la acción y usar ambos botones sin desplazamiento horizontal

### Requirement: Recuperación cuando cambia el seguimiento por lotes de una recepción

Tras comprobar si la clave ya tiene un resultado, una recepción incompatible con el seguimiento vigente de lotes SHALL devolver `409` sin modificar la orden ni el inventario. La interfaz SHALL actualizar las opciones y permitir registrar las cantidades recuperadas con una clave nueva.

#### Scenario: Cambio de seguimiento antes de confirmar la recepción
- **WHEN** se reintenta una recepción que indica un lote después de desactivar el seguimiento, o que omite un lote después de activarlo
- **THEN** el servidor SHALL rechazar una solicitud sin recepción previa y el formulario SHALL permitir corregirla según la configuración vigente

### Requirement: Alta de lotes desde una partida pendiente de recepción

Una partida pendiente con gestión por lotes SHALL ofrecer el alta a la persona con permiso de creación, fijando producto, variante y almacén de destino. Guardar el lote SHALL actualizar las opciones de recepción y conservar las cantidades ya ingresadas.

#### Scenario: Registrar un nuevo lote antes de recibir
- **WHEN** una persona autorizada guarda un lote desde una partida pendiente
- **THEN** la hoja SHALL permitir seleccionarlo para la recepción, conservar los demás datos del borrador y dejar la orden y las existencias intactas hasta registrar la recepción

### Requirement: Rechazo recuperable por saldo previo sin valoración

Después de comprobar la clave de idempotencia, una recepción que el Kardex rechaza por el saldo previo sin valoración SHALL devolver `409`, conservar la orden, el inventario y el historial, y permitir recuperar los datos editables.

#### Scenario: Reintento con saldo en conflicto
- **WHEN** se reintenta una recepción sin resultado registrado y la posición de destino tiene existencias sin valoración que impiden aplicar su costo
- **THEN** la hoja SHALL mostrar el conflicto, identificar el producto y la variante si el saldo tiene historial secuenciado y permitir revisar las cantidades sin confirmar otra recepción

### Requirement: Preparación de órdenes históricas sin almacén de destino

El sistema SHALL exigir un almacén de destino existente de la empresa antes de registrar el envío. Si un borrador histórico carece de destino, el detalle SHALL explicar el requisito y permitir que un usuario con permiso de edición asigne un almacén antes de enviarlo.

#### Scenario: Enviar un borrador que perdió su almacén
- **WHEN** se intenta enviar un borrador sin almacén de destino
- **THEN** la orden SHALL permanecer en borrador y el sistema SHALL indicar que necesita un almacén de destino; al guardar un destino válido se podrá registrar el envío

#### Scenario: Recibir una orden histórica sin almacén
- **WHEN** una orden enviada o parcial carece de almacén y se intenta registrar una nueva recepción
- **THEN** el detalle SHALL mostrar el impedimento antes de capturar cantidades y el servidor SHALL rechazar el intento sin modificar orden ni inventario, después de verificar si la recepción ya estaba registrada

### Requirement: Protección de la versión revisada del borrador

El detalle SHALL leer cabecera y partidas en una instantánea coherente. El servidor MUST exigir la revisión consultada al editar, enviar o cancelar y comprobarla mientras la orden esté bloqueada. Una revisión obsoleta SHALL producir `409` sin cambiar la orden ni sus partidas. Una mutación exitosa SHALL avanzar la revisión.

#### Scenario: Dos guardados desde la misma revisión
- **WHEN** dos solicitudes válidas editan la misma revisión de un borrador
- **THEN** se aplica solo una y la otra recibe el conflicto. Las partidas guardadas y el inventario se conservan

#### Scenario: Envío o cancelación desde una versión anterior
- **WHEN** se confirma el envío o la cancelación de una revisión que cambió tras abrir el detalle o el diálogo
- **THEN** el servidor rechaza la transición y la persona puede abrir la versión guardada para revisarla antes de continuar

#### Scenario: Recuperación de una edición en conflicto
- **WHEN** el servidor rechaza el guardado por revisión obsoleta
- **THEN** el formulario conserva proveedor, almacén, fecha, notas y partidas editadas. La versión guardada se puede consultar en otra pestaña sin perder esos datos

#### Scenario: Revisión ausente o acceso ajeno
- **WHEN** una solicitud carece de revisión válida o intenta modificar una orden de otra empresa o con un rol sin permiso
- **THEN** el servidor MUST rechazarla sin modificar la orden ni revelar información de otra empresa

### Requirement: Almacén activo para preparar un borrador de compra

El servidor MUST exigir un almacén destino activo de la empresa para crear, editar o enviar un borrador de compra. La orden enviada SHALL conservar su destino y admitir recepciones según su estado y cantidades pendientes si el almacén se desactiva después del envío.

#### Scenario: Cambia el estado del almacén de un borrador
- **WHEN** se abre un borrador cuyo almacén destino está inactivo o se intenta guardar o enviar la orden con ese destino
- **THEN** el formulario SHALL mostrar la condición y permitir elegir un almacén activo. El servidor SHALL rechazar la operación con el destino inactivo sin cambiar orden ni partidas

#### Scenario: Recepción pendiente en el almacén asignado
- **WHEN** el almacén de una orden ya enviada o parcial se desactiva
- **THEN** el detalle SHALL conservar e identificar ese destino y el servidor SHALL permitir una recepción válida según la cantidad pendiente

### Requirement: Lectura de partidas en el detalle de compra

El detalle SHALL mostrar el producto, la variante y su SKU cuando estén disponibles, las unidades pedidas y recibidas, y el costo unitario exacto en soles. Los valores SHALL mantener encabezados accesibles y ajustarse al ancho disponible.

#### Scenario: Abrir el detalle a 320 px

- **WHEN** una persona abre una orden en una pantalla de 320 px
- **THEN** puede identificar cada partida y leer sus cantidades y el costo completo sin desplazamiento horizontal, incluso cuando el nombre o SKU es largo

#### Scenario: Comparar partidas en un espacio amplio

- **WHEN** el detalle tiene ancho para mostrar columnas
- **THEN** las partidas SHALL presentar las cantidades y los costos bajo encabezados comunes para facilitar su comparación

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

### Requirement: Regreso al contexto del listado de órdenes

El detalle y el alta de órdenes SHALL conservar el término, el estado y la página válidos del listado desde el que se abrieron. El regreso SHALL aplicar ese contexto y conservar los permisos y el alcance de empresa. Una apertura directa sin contexto SHALL ofrecer el listado general.

#### Scenario: Abrir una orden desde resultados filtrados

- **WHEN** una persona abre el detalle desde una página con filtros y usa el enlace de regreso
- **THEN** el listado SHALL mostrar la misma consulta y página. Si la página ya no tiene resultados, SHALL ofrecer volver a la primera página de esa consulta.

#### Scenario: Consultar recepciones o revisar una versión guardada

- **WHEN** una persona cambia la página del historial o abre la versión guardada de un borrador
- **THEN** el detalle SHALL conservar el contexto del listado. El regreso MUST excluir la página de recepciones.

#### Scenario: Crear una orden desde el listado

- **WHEN** una persona abre el alta desde una consulta y crea un borrador
- **THEN** el detalle de la nueva orden SHALL ofrecer regresar a esa consulta.

### Requirement: Historial por proveedor exacto

El listado SHALL admitir un identificador de proveedor y aplicar ese alcance además de búsqueda y estado. La paginación y el regreso desde una orden MUST mantener el proveedor. La pantalla SHALL identificar el alcance y ofrecer acceso al listado general.

#### Scenario: Proveedores homónimos

- **WHEN** la empresa tiene dos proveedores con el mismo nombre y se abre el historial de uno
- **THEN** las páginas SHALL incluir solo las órdenes de la relación seleccionada.

#### Scenario: Limpiar la búsqueda y el estado

- **WHEN** se limpian los filtros dentro de un historial de proveedor
- **THEN** el listado SHALL volver a la primera página de ese proveedor. Al elegir «Ver todas las órdenes», SHALL abrir el listado general.

#### Scenario: Identificador inválido, desconocido o ajeno

- **WHEN** una solicitud de listado indica un proveedor no disponible en la empresa activa
- **THEN** la consulta MUST devolver cero coincidencias y omitir los datos del proveedor.

### Requirement: Catálogo activo al preparar una orden de compra

Para crear o editar un borrador y registrar su envío, el servidor MUST comprobar en la transacción que cada partida tenga un producto activo de la empresa y una variante activa de ese producto.

#### Scenario: Una referencia se desactiva mientras se prepara la orden

- **WHEN** se intenta crear, editar o enviar un borrador con un producto o una variante que se desactivó
- **THEN** el servidor SHALL devolver un conflicto sin cambiar la orden ni sus partidas. El detalle del borrador SHALL identificar la partida afectada y permitir reemplazarla a quien pueda editarla.

#### Scenario: Borrador antiguo sin variante

- **WHEN** se intenta enviar un borrador con una partida que carece de variante
- **THEN** el servidor SHALL conservar el borrador y el detalle SHALL pedir una variante para esa partida.

#### Scenario: Se desactiva el catálogo tras el envío

- **WHEN** una orden enviada o parcial conserva referencias que se desactivaron después del envío
- **THEN** la recepción SHALL seguir disponible según las cantidades y la configuración de inventario de la orden.

### Requirement: Revisión de cantidades recuperadas ante cambios en las partidas

Si la orden aún admite recepciones, la interfaz SHALL conservar visibles las cantidades editadas de una recepción rechazada y actualizar el saldo y los lotes. Un nuevo envío MUST quedar bloqueado mientras se actualiza la orden o una cantidad indicada corresponda a una partida que ya no pueda recibirla.

#### Scenario: Se completa una partida en paralelo

- **WHEN** se recupera una recepción y otra sesión ya completó una de sus partidas
- **THEN** el formulario SHALL mostrar el saldo cero y la cantidad recuperada, e indicar que debe dejarla en cero para continuar con las otras partidas

#### Scenario: Se retira el último lote elegible

- **WHEN** una partida conserva una cantidad recuperada pero pierde su último lote elegible
- **THEN** el formulario SHALL mantener esa cantidad visible, explicar la falta de lotes y permitir elegir un lote si vuelve a haber opciones o dejar la cantidad en cero
- **AND** el servidor SHALL validar el lote y la cantidad en el siguiente envío con una clave nueva

#### Scenario: Se solicita recibir una partida histórica sin variante

- **WHEN** una solicitud autorizada de la empresa sin recepción previa indica una partida que carece de variante asignada
- **THEN** el servidor SHALL devolver un conflicto recuperable y conservar la orden, las existencias, los lotes y el kardex
- **AND** el formulario SHALL explicar el impedimento y permitir corregir el envío para las otras partidas

### Requirement: Recuperar la creación de un borrador

El alta desde el formulario SHALL identificar cada envío con una clave de la empresa y el usuario. La orden, sus partidas, el número y el registro de la solicitud SHALL quedar confirmados en una sola transacción.

#### Scenario: Se pierde la respuesta después de crear la orden

- **WHEN** la respuesta del alta se pierde o llega sin confirmación válida
- **THEN** la página SHALL conservar el borrador para reintentar la misma solicitud. Si ya se guardó, el servidor SHALL confirmar la orden creada y el formulario abrirá su detalle

#### Scenario: Dos solicitudes de la misma empresa y usuario

- **WHEN** llegan solicitudes concurrentes con la misma clave y el mismo contenido validado
- **THEN** el servidor SHALL asignar un único número y guardar una sola orden con sus partidas

#### Scenario: Rechazo confirmado o clave reutilizada

- **WHEN** el servidor rechaza una solicitud nueva o recibe una clave asociada a otro contenido
- **THEN** el sistema SHALL conservar las órdenes existentes. Un rechazo confirmado de una solicitud nueva SHALL permitir corregir el borrador antes de volver a enviar

### Requirement: Cambios locales antes de cambiar el estado del borrador

El detalle editable SHALL permitir registrar el envío o cancelar el borrador cuando los campos coincidan con la revisión guardada que muestra el detalle. Mientras se confirma una transición, el editor SHALL conservar los campos en solo lectura.

#### Scenario: El formulario tiene cambios locales

- **WHEN** la persona modifica el proveedor, el almacén, la fecha, las notas o las partidas sin guardar
- **THEN** el detalle SHALL indicar que puede guardar o descartar los cambios y bloquear el envío y la cancelación hasta resolverlos.

#### Scenario: Guardar o revertir los cambios

- **WHEN** se confirma el guardado de la revisión visible, se restauran los valores guardados de forma manual o se elige «Descartar cambios»
- **THEN** el detalle SHALL volver a permitir las transiciones autorizadas una vez que coincidan la revisión y los datos visibles. Al descartar, el foco SHALL volver al editor.

#### Scenario: Guardado en curso

- **WHEN** el formulario espera la respuesta del guardado o la actualización del detalle a la revisión guardada
- **THEN** el detalle SHALL mantener bloqueadas las transiciones hasta mostrar esa revisión.

### Requirement: Verificación del envío y la cancelación de una orden

La API SHALL identificar la orden, la acción y la revisión solicitada en la confirmación HTTP emitida después de aplicar la transición. El cliente SHALL verificar esa identificación y el estado HTTP esperado antes de anunciar que se registró el envío o la cancelación.

#### Scenario: Respuesta incompleta o correspondiente a otra solicitud

- **WHEN** la respuesta se pierde o llega sin la confirmación de la orden, la acción o la revisión esperada
- **THEN** el detalle SHALL actualizar el estado desde el servidor sin anunciar éxito. Si la orden sigue en borrador, SHALL mostrar un aviso accesible junto a las acciones y permitir volver a confirmar la versión visible una vez terminada la actualización.

#### Scenario: Se interrumpe la respuesta después de guardar

- **WHEN** la transición se guarda pero el navegador pierde su confirmación
- **THEN** la actualización SHALL mostrar el estado guardado y retirar las acciones de borrador. El detalle MUST NOT enviar otra transición automáticamente.

#### Scenario: Transición rechazada

- **WHEN** la revisión es obsoleta o la solicitud carece del permiso o del acceso a la orden
- **THEN** el servidor MUST rechazarla sin cambiar la orden, sin emitir confirmación y sin revelar datos de otra empresa.

### Requirement: Reintento accesible de los datos de recepción

El formulario SHALL comunicar el estado de la actualización de partidas y lotes y mantener bloqueados los registros nuevos mientras falte una actualización válida.

#### Scenario: Se reintenta la actualización con el teclado

- **WHEN** una persona activa el reintento de actualización tras un fallo
- **THEN** el foco SHALL permanecer en un aviso que informa si la consulta está en curso, vuelve a fallar o termina correctamente
- **AND** las cantidades editadas SHALL mantenerse disponibles si la orden aún admite recepciones
