## ADDED Requirements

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
