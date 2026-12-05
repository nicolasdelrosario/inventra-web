## Context

La pantalla de alta inicial redirige al selector al recargar si la cuenta tiene una membresía activa. El formulario que ya está abierto también necesita recuperar ese estado.

## Decisions

- La ruta de alta inicial usa la misma transacción de creación y adquiere primero un bloqueo sobre la fila de la cuenta. Después comprueba si la cuenta ya tiene una membresía activa en una empresa activa.
- Si existe una empresa disponible, la operación devuelve un conflicto identificado. El formulario abre el selector, que consulta las empresas autorizadas.
- Si falla la comunicación, el formulario conserva los campos y comunica que el resultado está por confirmar.

## Risks / Trade-offs

- La comprobación usa la cuenta de la sesión y solo abarca las solicitudes de alta inicial. La creación general sigue disponible para sus propios clientes.
