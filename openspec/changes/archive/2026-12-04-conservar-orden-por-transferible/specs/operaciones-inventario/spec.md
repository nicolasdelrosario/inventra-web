## MODIFIED Requirements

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
