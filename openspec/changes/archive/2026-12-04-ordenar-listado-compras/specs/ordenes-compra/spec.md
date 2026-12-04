## ADDED Requirements

### Requirement: Consulta y alta separadas en órdenes de compra
El listado SHALL mostrar las órdenes de la empresa activa con su número, proveedor, fecha de creación y estado. SHALL permitir buscar por número o proveedor, filtrar por estado y navegar por páginas desde las órdenes más recientes. La acción de crear SHALL abrir un formulario autorizado que carga sus opciones al entrar.

#### Scenario: Buscar y filtrar el listado
- **WHEN** una persona aplica un término de búsqueda o elige un estado
- **THEN** el listado SHALL mostrar las órdenes autorizadas que coinciden y SHALL conservar los filtros en la URL al navegar entre páginas

#### Scenario: Consultar órdenes en móvil
- **WHEN** una persona abre el listado con una pantalla de 320 px
- **THEN** puede consultar la información y abrir una orden sin desplazamiento horizontal

#### Scenario: Iniciar una nueva orden
- **WHEN** una persona con permiso de creación activa la acción de nueva orden
- **THEN** el sistema SHALL cargar el formulario con las opciones autorizadas de la empresa activa, permitir usarlo a 320 px sin desplazamiento horizontal y abrir el detalle del borrador después de guardarlo
