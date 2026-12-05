## Context

El servicio ya consulta la cabecera y las partidas juntas. La página usa el estado que obtiene de esa lectura para decidir si pide el historial y los lotes en consultas posteriores. Una recepción concurrente puede confirmarse en ese intervalo.

## Decisions

- Añadir una lectura del detalle que use la transacción de solo lectura con lectura repetible del proyecto y reutilice las consultas existentes. La misma conexión consulta la orden, los lotes pendientes y la página de entregas.
- Consultar los lotes del formulario cuando el estado de la orden y el permiso de recepción lo habiliten. Aplicar los permisos de lotes y movimientos al historial, igual que en la carga actual.
- Mantener la consulta de opciones para editar borradores en su flujo actual. La API de consulta sigue usando su respuesta existente de cabecera y partidas.

## Trade-offs

La transacción se mantiene abierta durante las consultas que componen el detalle. Su alcance termina antes de renderizar la pantalla y la siguiente solicitud vuelve a consultar los datos confirmados.
