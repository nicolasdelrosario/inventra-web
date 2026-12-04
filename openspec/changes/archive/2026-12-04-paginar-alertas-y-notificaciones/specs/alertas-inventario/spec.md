## ADDED Requirements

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
