# Spec Delta

## ADDED Requirements

### Requirement: Lectura de partidas en el detalle de compra

El detalle SHALL mostrar el producto, la variante y su SKU cuando estén disponibles, las unidades pedidas y recibidas, y el costo unitario exacto en soles. Los valores SHALL mantener encabezados accesibles y ajustarse al ancho disponible.

#### Scenario: Abrir el detalle a 320 px

- **WHEN** una persona abre una orden en una pantalla de 320 px
- **THEN** puede identificar cada partida y leer sus cantidades y el costo completo sin desplazamiento horizontal, incluso cuando el nombre o SKU es largo

#### Scenario: Comparar partidas en un espacio amplio

- **WHEN** el detalle tiene ancho para mostrar columnas
- **THEN** las partidas SHALL presentar las cantidades y los costos bajo encabezados comunes para facilitar su comparación
