# Tasks

## 1. Kardex y controles

- [x] 1.1 Corregir el mapeo de columnas y verificar valores cero, ausentes y positivos en pantalla y CSV con pruebas focalizadas.
- [x] 1.2 Añadir nombres accesibles al selector de filas y acciones de stock/lotes; comprobar controles en navegador y pruebas.
- [x] 1.3 Comprobar orden, exportación y tenant con datos sintéticos aislados y conservar los filtros existentes; registrar resultados y límites.

## 2. Verificación

- [x] 2.1 Ejecutar detector Impeccable, lint, typecheck, pruebas y build; registrar evidencia.

### Evidencia y límites

- QA aislado: kardex muestra entrada 10, salida 0, saldo 10, costo unitario S/ 1.25 y total S/ 12.50; ambos CSV contienen `10,0,10,125,1250` para esas columnas. Una fila sintética adicional con importes cero se ve como cero; orden descendente por entrada funciona tras recarga. Al cambiar a otra empresa no aparece el producto anterior.
- En stock y lotes se identifican por nombre los botones de acciones de la fila; el selector compartido se expone como «Filas por página». No se enviaron operaciones de inventario.
- Pruebas de columnas renderizadas cubren valores positivos, cero y ausencia. `pnpm test`: 85 pasan, 19 integraciones omitidas. `pnpm build`, `pnpm typecheck`, `pnpm lint` y detector Impeccable `[]` pasan; la primera ejecución de lint indicó orden de imports en la prueba y se corrigió antes de repetirla.
- No se calculó contraste numérico ni se probaron todos los filtros, roles o dispositivos físicos. La auditoría previa con filas comprobó 12 combinaciones sin desbordamiento global.
- Revisión estática adicional: el orden por producto y almacén en stock, lotes y kardex usa IDs de entidad mientras muestra nombres. Es un comportamiento previo ajeno al mapeo de cantidades; requiere análisis y pruebas de servicio por separado.
- `openspec validate --specs` pasó 15/15 con advertencias existentes de requisitos largos. La validación estricta de la especificación principal `kardex-e-historial` falla por la longitud preexistente de «Orden total y saldos consecutivos»; el delta de este cambio pasa validación estricta.

## Workflow follow-up

- Sincronizar delta, validar y archivar OpenSpec; revisar diff y crear commit acotado sin push.
