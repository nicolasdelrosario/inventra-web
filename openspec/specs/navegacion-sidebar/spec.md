# navegacion-sidebar Specification

## Purpose
La navegación lateral permite recorrer el espacio de trabajo, reconocer la página activa y abrir los grupos por teclado o desde el panel móvil. Los cambios de estado respetan la preferencia de movimiento reducido.

## Requirements

### Requirement: Transición de submenús

Los submenús SHALL abrirse y cerrarse con una transición breve que comunique el cambio de estado, con indicador de flecha sincronizado. La transición SHALL respetar la preferencia de movimiento reducido y conservar la exclusividad existente de un único grupo abierto.

#### Scenario: Abrir o cerrar un grupo

- **WHEN** la persona activa un grupo que contiene opciones
- **THEN** el contenido y su flecha cambian de estado con una animación sincronizada
- **AND** cualquier otro grupo abierto se cierra

#### Scenario: Movimiento reducido

- **WHEN** el sistema indica `prefers-reduced-motion: reduce`
- **THEN** la apertura y el cierre no realizan movimiento animado

### Requirement: Alternancia accesible de grupos del sidebar
El sidebar SHALL permitir alternar cada grupo con hijos entre abierto y cerrado al activar su control; solo un grupo SHALL estar abierto a la vez. La interacción SHALL funcionar con teclado y reflejar el estado accesible correcto. La navegación a una URL hija SHALL mostrar su grupo activo abierto, y las animaciones SHALL respetar `prefers-reduced-motion`.

#### Scenario: Alternar un grupo
- **WHEN** el usuario activa un grupo abierto
- **THEN** el submenú queda cerrado

#### Scenario: Exclusividad
- **WHEN** el usuario abre otro grupo
- **THEN** el primero queda cerrado y el segundo abierto

#### Scenario: URL de una ruta hija
- **WHEN** la persona entra a una URL hija, sigue un enlace o vuelve a esa ruta desde el historial
- **THEN** el grupo correspondiente se muestra abierto y el hijo activo
- **AND** el enlace de página actual tiene `aria-current="page"` cuando coincide con la URL

#### Scenario: Movimiento reducido
- **WHEN** el sistema solicita movimiento reducido
- **THEN** abrir y cerrar no reproduce animación

### Requirement: Panel de navegación en móvil

El panel de navegación móvil SHALL permitir regresar al contenido mediante un control de cierre visible y cerrar cuando la persona navega en la pestaña actual desde uno de sus enlaces.

#### Scenario: Navegar desde el panel

- **WHEN** la persona elige un destino en la navegación móvil
- **THEN** se muestra la página elegida y se cierra el panel

#### Scenario: Cerrar sin cambiar la ruta

- **WHEN** la persona usa el botón de cerrar o presiona Escape
- **THEN** el panel se cierra y la ruta actual se conserva

### Requirement: Foco del panel lateral

El disparador de navegación SHALL anunciar si el panel está expandido. La navegación desplazada fuera de la vista en escritorio MUST quedar fuera del recorrido de teclado. Si al cerrar el panel se pierde el foco, SHALL recuperarse en el disparador disponible.

#### Scenario: Contraer desde el escritorio

- **WHEN** se contrae la navegación mientras el foco está en uno de sus controles
- **THEN** el foco SHALL pasar al disparador y Tab SHALL omitir el panel desplazado fuera de la vista.

#### Scenario: Cerrar con Escape en móvil

- **WHEN** se cierra el panel móvil con Escape o el control «Cerrar navegación»
- **THEN** el disparador SHALL volver a recibir el foco y anunciar el panel contraído.
