# Ciclo de lotes Specification

## Purpose

Esta capacidad establece el ciclo de vida de lotes por producto, variante y almacén, conectando cada saldo con operaciones de inventario sin perder la trazabilidad histórica.

## Requirements

### Requirement: Lote válido por ámbito y producto
El sistema MUST verificar que el lote corresponde al tenant, producto, variante y almacén de la operación. Las entradas de productos con lotes MUST especificar un lote. Las salidas y transferencias MUST conservar la selección explícita o asignar lotes automáticamente cuando no se indique uno. La asignación, los movimientos, las existencias y el kardex MUST actualizarse de forma atómica, al igual que la comprobación y el cambio de `hasLots`.

#### Scenario: Movimiento de producto con lotes sin lote
- **WHEN** se intenta ingresar existencias de un producto `hasLots` sin lote identificado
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

#### Scenario: Desactivar lotes con existencias
- **WHEN** se intenta desactivar `hasLots` mientras existe saldo positivo en uno o más lotes del producto
- **THEN** el sistema rechaza el cambio y conserva configuración y saldos

#### Scenario: Activar lotes con stock no asignado
- **WHEN** se intenta activar `hasLots` y existe stock positivo sin saldo de lote equivalente
- **THEN** el sistema rechaza el cambio sin modificar existencias ni historial

#### Scenario: Carrera entre cambio de configuración y movimiento
- **WHEN** una transición de `hasLots` y una operación de inventario concurrentes podrían producir saldos incompatibles
- **THEN** las operaciones se serializan o una falla íntegramente, de modo que no queda discrepancia entre stock y saldos de lote

#### Scenario: Lote de otro recurso o tenant
- **WHEN** una operación presenta un lote de otra empresa, producto, variante o almacén
- **THEN** el sistema rechaza la operación sin alterar saldos ni historial

#### Scenario: Salida sin lote explícito
- **WHEN** una persona autorizada crea una salida para un producto con lotes sin especificar lote
- **THEN** el servidor asigna saldo vigente FEFO/FIFO y crea partidas/Kardex por cada lote usado

#### Scenario: Transferencia con asignación automática
- **WHEN** se transfiere cantidad de un producto con lotes sin especificar lote
- **THEN** el servidor asigna desde el almacén de origen, crea en destino las filas de esos lotes y conserva fechas, costo y cantidades de cada fragmento

#### Scenario: Lotes vencidos o sin vencimiento
- **WHEN** se asigna automáticamente un producto con lotes
- **THEN** el servidor MUST aplicar FEFO a los lotes con fecha vigente y FIFO a los lotes sin fecha después de los fechados, con desempate por `createdAt, id`
- **AND** los lotes vencidos quedan excluidos y las fechas de hoy son válidas todo el día en `America/Lima`

#### Scenario: Saldo distribuido en varios lotes
- **WHEN** el primer lote elegible no alcanza la cantidad solicitada, pero otros elegibles suman el saldo suficiente
- **THEN** el servidor reparte la cantidad en orden y registra una partida por lote

#### Scenario: Insuficiencia de saldo elegible
- **WHEN** los lotes no vencidos disponibles no alcanzan la cantidad solicitada
- **THEN** la transacción se rechaza y conserva stock, lotes, movimientos y Kardex sin cambios

#### Scenario: Tenant o almacén ajeno
- **WHEN** un usuario intenta usar una referencia de otro tenant o almacén
- **THEN** el servidor la rechaza sin revelar ni modificar datos ajenos

### Requirement: Cantidad de lote consistente con stock
El saldo de cada lote MUST cambiar atómicamente con el stock del mismo producto, variante y almacén. Una transferencia MUST conservar el número de lote en una fila independiente por almacén y trasladar exactamente la cantidad solicitada al destino, sin duplicar saldo; los registros de kardex MUST enlazar ambas filas al mismo movimiento e ítem.

#### Scenario: Transferencia de lote
- **WHEN** se transfiere una cantidad válida desde un lote en el almacén de origen
- **THEN** el sistema MUST reducir ese saldo y reflejar igual cantidad disponible para ese lote en destino, junto con la trazabilidad de ambas ubicaciones

#### Scenario: Salida supera saldo del lote
- **WHEN** una salida supera el saldo disponible del lote identificado
- **THEN** el sistema MUST rechazar la operación y preservar stock, saldo del lote e historial

### Requirement: Alta y conservación de lotes
El alta de metadatos de lote MUST inicializar sus cantidades en cero sin crear stock. El sistema MUST impedir borrar lotes con saldo o referencias históricas y limitar las modificaciones de saldo a operaciones registradas.

#### Scenario: Alta sin entrada
- **WHEN** se crea un lote sin una entrada de inventario asociada
- **THEN** el sistema MUST dejar el stock sin cambios y no atribuir saldo inicial al lote

#### Scenario: Primera entrada de una fila de lote
- **WHEN** se registra la primera entrada real de inventario en una fila de lote
- **THEN** el sistema MUST fijar `initialQuantity` a esa cantidad y MUST NOT admitir un valor proporcionado por el cliente ni una edición manual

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

### Requirement: Filtrado por fecha registrada de lote

Los filtros de fabricación y vencimiento MUST comparar el día UTC registrado del lote con el día seleccionado y MUST usar la misma condición para el listado y su CSV. Los operadores de extremos inclusivos y los rangos MUST incluir todo el día indicado. Los filtros relativos que usan un desfase MUST tomar como referencia el día civil actual de Lima.

#### Scenario: Rango de un día

- **WHEN** una persona filtra la fabricación o el vencimiento por un solo día desde una zona horaria diferente
- **THEN** la lista y el CSV incluyen los lotes de ese día hasta el último instante previo a la medianoche UTC siguiente

#### Scenario: Antes o después de un día

- **WHEN** el operador es antes de o después de un día indicado
- **THEN** el sistema excluye del resultado los lotes registrados dentro de ese día

#### Scenario: Fecha de creación en distintas zonas horarias

- **WHEN** el servidor y el navegador muestran la tabla desde zonas horarias distintas
- **THEN** ambos presentan el día de creación del lote en `America/Lima`

### Requirement: Selección de lotes en la hoja de movimientos
La hoja de movimientos SHALL ofrecer lotes de la posición seleccionada para los productos que los requieren. Las entradas SHALL exigir un lote. Las salidas y transferencias SHALL ofrecer asignación automática y selección explícita entre lotes de origen con saldo, identificando los vencidos.

#### Scenario: Entrada con un lote vacío
- **WHEN** un usuario autorizado selecciona producto, variante y almacén destino con un lote vacío
- **THEN** la hoja SHALL permitir elegir ese lote y registrar la entrada en existencias, lote y kardex.

#### Scenario: Cambio de posición
- **WHEN** cambia el producto, la variante o el almacén del que depende el lote
- **THEN** la hoja SHALL eliminar la selección previa y mostrar solo los lotes de la nueva posición.

#### Scenario: Opciones de otra empresa
- **WHEN** un usuario consulta la posición de otra empresa
- **THEN** el servidor SHALL devolver una lista vacía. Un usuario sin permiso de lectura de lotes SHALL recibir un rechazo.

### Requirement: Asignación automática junto a lotes explícitos
En salidas y transferencias que mezclan líneas automáticas y explícitas, el servicio SHALL descontar del saldo asignable las cantidades solicitadas explícitamente antes de aplicar FEFO/FIFO.

#### Scenario: Un lote elegido también es el primero por vencimiento
- **WHEN** una partida explícita consume un lote que también sería el primero para una partida automática, y otros lotes vigentes tienen saldo suficiente
- **THEN** el sistema SHALL conservar el lote elegido y asignar a la partida automática solo el saldo restante, independientemente del orden de las partidas.

#### Scenario: El mismo lote con otra escritura del UUID

- **WHEN** el UUID de un lote explícito usa mayúsculas y el lote también aparece entre las opciones automáticas
- **THEN** el servidor reservará primero la cantidad explícita y aplicará FEFO o FIFO al saldo restante de los lotes elegibles

### Requirement: Corrección de un número de lote repetido

El servicio SHALL responder con HTTP 409 cuando la creación o edición infrinja la unicidad del número para la empresa, producto, variante y almacén. La hoja SHALL mostrar el conflicto, conservar el borrador y permitir corregirlo. El servidor MUST conservar los saldos y referencias de los lotes existentes ante un rechazo.

#### Scenario: Número repetido en la misma posición

- **WHEN** una persona crea un lote o cambia su número a uno que ya existe para la misma posición
- **THEN** el servicio SHALL devolver un conflicto y la hoja SHALL mostrar el motivo mientras conserva las selecciones y fechas. La persona podrá corregir el número y volver a guardar.

#### Scenario: Mismo número en otra posición

- **WHEN** el número coincide con uno de otra empresa, producto, variante o almacén
- **THEN** esa coincidencia SHALL permitir registrar el lote si sus datos y permisos son válidos, sin revelar registros ajenos.

#### Scenario: Controles y posición identificables en edición

- **WHEN** se abre la hoja para editar un lote
- **THEN** la hoja SHALL mostrar su producto, variante y almacén, ofrecer controles con etiquetas accesibles y cargar sus datos guardados. En una pantalla estrecha SHALL utilizar el ancho disponible.

### Requirement: Identificar variantes y abrir el historial de un lote

La lista y la exportación de lotes SHALL identificar la variante por su nombre y SKU. La lista SHALL permitir ordenar por esa columna y ofrecer acceso al Kardex de cada lote a las personas con permiso de lectura de historial.

#### Scenario: Número de lote repetido en varias variantes

- **WHEN** dos lotes comparten número, producto y almacén
- **THEN** la lista y su CSV SHALL distinguirlos por el SKU de variante. En pantallas estrechas el SKU SHALL verse junto al número de lote. El orden de la lista SHALL ser estable al paginar.

#### Scenario: Abrir el historial desde una fila

- **WHEN** una persona con permiso de lectura de historial elige «Ver en Kardex»
- **THEN** el Kardex SHALL abrirse con el identificador exacto de ese lote. Los roles sin ese permiso no verán la acción.

### Requirement: Vigencia del seguimiento por lotes en cambios y entradas

El servidor SHALL comprobar la configuración vigente antes de modificar el seguimiento por lotes o registrar una entrada. La edición de la configuración y las entradas SHALL serializarse por producto dentro de la empresa activa y conservar los saldos e historial cuando una operación se rechace.

#### Scenario: Desactivar con stock completamente asignado
- **WHEN** una persona autorizada desactiva el seguimiento de un producto con saldo de lote positivo aunque el stock coincida con el saldo de lotes
- **THEN** el servidor SHALL devolver `409`, conservar la configuración y los saldos, y la hoja SHALL presentar el motivo sin descartar el borrador

#### Scenario: Desactivar un producto con lotes agotados
- **WHEN** todos los lotes están sin saldo, su stock es compatible y la persona tiene permiso de edición
- **THEN** el servidor SHALL cambiar la configuración y conservar los lotes agotados y su historial

#### Scenario: Entrada preparada con seguimiento desactivado en otra sesión
- **WHEN** una entrada incluye un lote pero el producto ya se gestiona sin lotes
- **THEN** el servidor SHALL rechazar la entrada sin efectos y la hoja SHALL recuperar las opciones vigentes sin perder la cantidad indicada

### Requirement: Alta de lotes desde una entrada de inventario

La hoja de entrada SHALL ofrecer el alta de lote para la posición completa de un producto con lotes cuando la persona tenga permiso de creación. El alta SHALL mostrar y conservar la posición seleccionada y crear un lote sin saldo conforme a las comprobaciones del servidor.

#### Scenario: Crear el lote que falta para una entrada
- **WHEN** una persona autorizada registra un lote desde una entrada en curso
- **THEN** el nuevo lote SHALL quedar disponible en el selector de esa posición y la hoja SHALL conservar el borrador. El alta SHALL conservar el stock y el Kardex hasta registrar la entrada

#### Scenario: Rechazar o cancelar el alta de lote
- **WHEN** el alta encuentra un conflicto o se cancela desde la hoja de entrada
- **THEN** la entrada SHALL permanecer editable con sus valores previos. Ante un conflicto la persona SHALL poder corregir el número en la hoja de lote

### Requirement: Fechas compatibles al reutilizar un lote de destino

Las transferencias SHALL reutilizar un lote del mismo número, producto y variante en el almacén de destino únicamente cuando sus días registrados de fabricación y vencimiento coinciden con los del origen. Una fecha ausente SHALL coincidir solo con otra ausente.

#### Scenario: Fechas incompatibles en el destino
- **WHEN** una transferencia explícita o automática encuentra un lote con el mismo número en destino y alguna fecha no coincide con la de origen
- **THEN** el servidor SHALL devolver un conflicto que identifique el lote y conservar las cantidades, fechas e historial de ambos almacenes

#### Scenario: Horas distintas en el mismo día
- **WHEN** la hora guardada para una de las fechas difiere pero corresponde al mismo día UTC en origen y destino
- **THEN** la transferencia SHALL conservar las fechas registradas y actualizar ambas ubicaciones con sus referencias al Kardex

#### Scenario: Alta y transferencia concurrentes hacia el mismo lote
- **WHEN** un alta manual y una transferencia intentan crear el mismo lote en destino
- **THEN** las escrituras SHALL serializarse por producto sin interbloqueo y conservar un único lote en destino con las fechas verificadas

### Requirement: Vencimiento visible al seleccionar lotes

Las opciones de lote para movimientos y recepciones SHALL mostrar la fecha de vencimiento registrada si existe e indicar si el lote está vencido en Lima. La fecha y el estado de la selección SHALL permanecer visibles junto al control. La consulta MUST respetar la empresa y la posición autorizadas.

#### Scenario: Elegir un lote que vence hoy

- **WHEN** un lote vence en el día actual de Lima y se ofrece como opción
- **THEN** el selector SHALL mostrar la fecha como vigente durante ese día

#### Scenario: Seleccionar un lote vencido en una recepción

- **WHEN** una persona elige explícitamente un lote vencido en el almacén de la orden
- **THEN** el formulario SHALL mostrar su fecha y estado junto al campo y permitir registrar la recepción según sus reglas vigentes

### Requirement: Consultar los lotes de una posición de stock

Control de stock SHALL enlazar los lotes de una posición con seguimiento por lotes cuando la persona tiene permiso de lectura de lotes. La vista SHALL identificar el alcance y ofrecer volver al listado general. Si la posición está disponible para la persona, SHALL mostrar el producto, la variante y el almacén y ofrecer volver a esa posición de stock.

#### Scenario: Abrir una posición con lotes

- **WHEN** una persona autorizada abre «Ver lotes» desde Control de stock
- **THEN** el listado SHALL incluir únicamente los lotes del producto, variante y almacén de esa posición en la empresa activa, incluidos los agotados y vencidos.

#### Scenario: Filtrar o exportar desde la posición

- **WHEN** la persona filtra, cambia de modo, pagina o exporta los lotes de una posición
- **THEN** la tabla, el conteo y el CSV MUST conservar el alcance de esa posición.

#### Scenario: Posición inválida, desconocida o de otra empresa

- **WHEN** la posición indicada no está disponible en la empresa activa
- **THEN** el listado y el CSV MUST devolver cero coincidencias y omitir los datos de la posición.

### Requirement: Alta de lote en una posición de stock

Una vista de lotes de una posición de stock SHALL ofrecer el alta con esa posición fija cuando el usuario tenga permisos para consultar la posición y crear lotes y la posición use seguimiento por lotes.

#### Scenario: Crear desde una posición autorizada

- **WHEN** la persona abre el alta en la posición visible de un producto con seguimiento por lotes
- **THEN** la hoja SHALL identificar el producto, la variante con su SKU y el almacén y usar esa posición sin pedir que la seleccione de nuevo
- **AND** al guardar, la vista SHALL conservar su alcance y mostrar el lote entre los resultados que coincidan con los filtros vigentes. El lote MUST iniciar con saldo cero y el stock y el Kardex MUST conservarse

#### Scenario: Contexto no apto para el alta

- **WHEN** se abre el alcance de un lote exacto o una posición inválida, ajena, sin seguimiento por lotes o sin los permisos requeridos
- **THEN** la vista MUST omitir el alta dentro de ese alcance y conservar el enlace al listado general. El alta general SHALL estar disponible para quienes tengan permiso de creación

### Requirement: Edición parcial de metadatos del lote

La hoja SHALL enviar solo los metadatos editados del lote y representar el borrado explícito de una fecha con nulo. El servidor SHALL conservar los campos omitidos y validar el par de fechas resultante dentro de la empresa activa.

#### Scenario: Cambios compatibles en campos distintos

- **WHEN** la persona guarda un campo mientras otra edición ya actualizó otro campo del mismo lote
- **THEN** el servidor SHALL conservar el otro cambio junto con las cantidades y el historial del lote

#### Scenario: Cambio de fecha incompatible con la fecha vigente

- **WHEN** la fecha editada produciría un vencimiento anterior a la fabricación registrada
- **THEN** el servidor SHALL rechazar la escritura. La hoja SHALL conservar el borrador y mostrar la fecha registrada con la que entra en conflicto

#### Scenario: Quitar una fecha

- **WHEN** la persona borra una fecha previamente registrada
- **THEN** el servidor SHALL guardar esa fecha como ausente y conservar los demás metadatos omitidos

### Requirement: Elegibilidad del producto al crear un lote

La búsqueda del alta general SHALL mostrar productos activos con seguimiento por lotes de la empresa activa. El filtro SHALL aplicarse antes del límite de resultados. El servidor MUST validar el seguimiento vigente y la pertenencia de todas las referencias antes de insertar metadatos.

#### Scenario: Buscar un producto elegible

- **WHEN** una persona autorizada busca en el alta general por nombre o SKU
- **THEN** el selector SHALL devolver coincidencias de productos con seguimiento de la empresa activa y conservar las reglas vigentes para seleccionar variantes.

#### Scenario: Alta con seguimiento desactivado

- **WHEN** una persona solicita la creación de un lote para un producto sin seguimiento, incluido un cambio de configuración posterior a la selección
- **THEN** el servidor MUST rechazar el alta sin crear lote, movimiento, saldo ni asiento de Kardex. La hoja SHALL conservar el borrador y comunicar la causa.

#### Scenario: Alta de metadatos elegible

- **WHEN** las referencias pertenecen a la empresa, la persona tiene permiso y el producto usa seguimiento
- **THEN** el alta SHALL crear el lote con saldo cero conforme a las reglas vigentes, sin afectar stock ni Kardex.
