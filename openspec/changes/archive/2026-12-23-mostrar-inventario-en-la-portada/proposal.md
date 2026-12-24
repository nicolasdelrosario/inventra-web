## Why

La portada describe Inventra con una lista estática que no enseña qué hace el producto. Sus divisores usan el gris reservado a los controles, la cabecera y el hero no comparten margen con el resto, y el texto promete funciones que no existen: aprobar órdenes, reportes por etiqueta o proveedor y roles con otros nombres.

## What Changes

- Convertir la muestra del hero en un almacén ilustrativo: registrar una entrada o una salida mueve las cajas, el saldo y el kardex de ejemplo.
- Acompañar cada capacidad con una miniatura fiel a la aplicación y ordenarlas según se usan.
- Usar un tono propio para los divisores, un solo margen y un cierre con la llamada de contacto después de las preguntas.
- Corregir las descripciones, las preguntas frecuentes y los nombres de los roles.
- Destacar la demo cuando está habilitada, porque el registro público está cerrado.
- Separar cabecera, contenido y pie en sus regiones y ofrecer un enlace para saltar al contenido.

Queda fuera de alcance el panel, el acceso y cualquier dato o consulta real.

## Acceptance Criteria

- La muestra parte de un estado completo sin JavaScript y sus saldos cuadran con los movimientos listados.
- El aviso de stock bajo aparece cuando el saldo es menor que el mínimo, igual que en la aplicación.
- La portada no desborda a 320, 390, 768 y 1440 px, en claro y oscuro.
- Con movimiento reducido el contenido y los cambios son inmediatos.

## Capabilities

### Modified Capabilities

- `experiencia-global`: precisa la muestra interactiva y la fidelidad del contenido de la portada.

## Impact

`src/components/layout/`, `src/config/landing.ts`, `src/app/page.tsx`, `src/app/globals.css`, `DESIGN.md` y las pruebas de la portada.
