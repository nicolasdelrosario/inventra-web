## ADDED Requirements

### Requirement: Recuperación de referencias de movimiento duplicadas

El registro de movimientos SHALL devolver un conflicto recuperable cuando la referencia ya se use en la empresa activa. El conflicto SHALL conservar la atomicidad del movimiento y sus efectos. La interfaz SHALL identificar el campo, conservar el resto del formulario y permitir el reintento.

#### Scenario: Referencia ya registrada
- **WHEN** se intenta guardar un movimiento con una referencia existente en la empresa activa
- **THEN** la API SHALL responder 409, la interfaz SHALL mostrar el error junto a «Número de referencia» y SHALL permitir guardar al corregirla sin volver a ingresar los demás datos

#### Scenario: Dos solicitudes con la misma referencia
- **WHEN** dos solicitudes válidas de la empresa intentan registrar simultáneamente la misma referencia
- **THEN** solo una SHALL registrar el movimiento y actualizar el stock, los lotes y el Kardex. La otra SHALL devolver el conflicto.
