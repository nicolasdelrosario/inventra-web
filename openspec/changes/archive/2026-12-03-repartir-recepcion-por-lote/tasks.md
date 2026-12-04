## 1. Implementación

- [x] 1.1 Permitir editar varias filas por partida con lotes elegibles distintos y validar el saldo compartido.
- [x] 1.2 Enviar y recuperar cada par de cantidad y lote con el formato de recepción existente.

## 2. Verificación

- [x] 2.1 Comprobar en PostgreSQL que una recepción repartida genera un movimiento, conserva los lotes y actualiza el kardex una sola vez.
- [x] 2.2 Comprobar en navegador la edición, el foco de teclado, el saldo, la recarga y el reintento. Revisar el formulario en móvil y escritorio.
- [x] 2.3 Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`. Validar y archivar en OpenSpec.
