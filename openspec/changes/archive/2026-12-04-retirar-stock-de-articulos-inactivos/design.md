# Design

## Decisions

- Con un almacén origen, las opciones comprueban saldo físico positivo en una variante de la misma empresa y ubicación. El saldo transferible sigue calculándose en la consulta de posición, con reservas y lotes. Las búsquedas de productos conservan el límite y la prioridad por SKU.
- Resolver las selecciones existentes por identificador y mostrar el estado, aunque dejen de aparecer entre las sugerencias por almacén. Los formularios conservan cantidad y referencia cuando cambia el origen.
- Validar la vigencia de producto y variante para entradas manuales de compra o devolución durante la transacción que bloquea el producto. El selector admite referencias inactivas al capturar un ajuste de conteo, incluido el ajuste mediante movimiento de una partida con lotes. La recepción de una orden enviada usa sus propias reglas.
- Reutilizar el selector con búsqueda de Movimientos en Stock y conservar sus controles de teclado, error y reintento.

## Migration Plan

Desplegar interfaz y API juntas. Se usan los estados de catálogo y saldos existentes.
