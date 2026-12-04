## ADDED Requirements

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
