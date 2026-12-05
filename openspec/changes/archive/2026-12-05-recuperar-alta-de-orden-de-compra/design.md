## Context

El número de orden se asigna dentro de la transacción de creación. Un fallo al recibir la respuesta deja al navegador sin el identificador de la orden.

## Decisions

- Registrar la clave de solicitud y un resumen del contenido validado junto a la orden y sus partidas en la misma transacción. Serializar peticiones de la misma clave dentro de la empresa y la cuenta.
- Consultar el registro de la solicitud antes de volver a validar el catálogo o consumir un número. Repetir la misma solicitud recupera la orden existente.
- Confirmar que la respuesta corresponde a la clave enviada. Ante un resultado incierto, conservar el contenido y ofrecer el reintento desde la misma página. Un rechazo confirmado permite corregir el borrador.
- Mantener la creación sin clave para los clientes anteriores y el alta interna de la demo.

## Risks / Trade-offs

- El despliegue de la función requiere aplicar la migración aditiva. El reintento del formulario se conserva mientras la página de alta sigue abierta.
