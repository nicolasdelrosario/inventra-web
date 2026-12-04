## ADDED Requirements

### Requirement: Consulta de posiciones que impiden valorar el inventario

La aplicación SHALL permitir a las personas con permiso de lectura de Kardex consultar las posiciones con saldo positivo que impiden calcular una valoración completa. La lectura SHALL respetar la empresa activa y mostrar la causa, el producto, la variante, el almacén y los saldos registrados cuando existan.

#### Scenario: Historial de valoración incompleto
- **WHEN** una posición positiva carece de asiento secuenciado, su secuencia o cantidad no coincide con el último asiento o ese saldo carece de valor positivo
- **THEN** la lista SHALL identificar la posición y el motivo, con navegación por páginas y enlaces autorizados al stock y al historial
