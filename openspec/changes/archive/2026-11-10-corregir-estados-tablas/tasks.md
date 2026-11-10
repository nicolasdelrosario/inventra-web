# Tasks

## 1. Auditoría y estados compartidos

- [x] 1.1 Auditar stock, lotes y kardex con filas sintéticas a 390 y 1440 px, claro y oscuro; registrar overflow, contraste, accesibilidad y límites.
- [x] 1.2 Corregir el mensaje vacío y la paginación sin alterar estados poblados; añadir prueba focalizada que cubra cero, una y múltiples páginas y preservar casos desconocidos.
- [x] 1.3 Comprobar en navegador el mensaje vacío en móvil y los controles de paginación con datos; registrar evidencia.

## 2. Verificación

- [x] 2.1 Ejecutar detector Impeccable, `pnpm lint`, `pnpm typecheck`, pruebas y `pnpm build`; registrar resultados.

### Evidencia parcial

- QA aislado para tablas vacías: stock, lotes y kardex a 390 y 1440 px muestran «Sin resultados.» dentro del viewport y «Página 0 de 0», sin overflow global. En kardex vacío los cuatro botones de navegación están deshabilitados.
- Con 12 productos sintéticos, la navegación pasa de «Página 1 de 2» a «Página 2 de 2», con controles anterior/siguiente correctos. Una URL manual fuera de rango sigue mostrando «Página 3 de 2»; es un caso previo distinto al total cero.
- Pruebas renderizadas cubren totales cero, positivo y desconocido (`-1`); el estado visual vacío también se comprobó en navegador. Revisión de código sin hallazgos confirmados.
- `pnpm lint`, `pnpm typecheck`, `pnpm build` y `pnpm test`: 83 pruebas pasan y 19 integraciones omitidas por servicios no configurados. Detector Impeccable `[]`. Los recursos de esta QA se eliminaron.
- Auditoría separada con una fila sintética por vista: 12 combinaciones de tamaños y temas sin desbordamiento global. A 390 px, ancho desplazable/contenedor: stock 1087/356, lotes 1179/356, kardex 1440/356; el desplazamiento interno respondió. No se calculó contraste numérico ni se probaron todos los roles o teclas.
- Se detectaron valores de kardex mostrados como guiones y nombres accesibles faltantes en acciones de stock/lotes y selector de paginación; se documentan para corrección en `corregir-kardex-y-controles`. No se ejecutaron transacciones de inventario y los recursos de QA se eliminaron.

## Workflow follow-up

- Sincronizar el delta, validar y archivar OpenSpec; revisar diff y crear commit acotado sin push.
