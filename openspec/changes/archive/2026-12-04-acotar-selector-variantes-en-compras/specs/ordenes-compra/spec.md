# Spec Delta

## MODIFIED Requirements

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
