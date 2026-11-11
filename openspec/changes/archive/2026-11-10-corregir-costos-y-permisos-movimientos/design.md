# Design

## Context

Ver `proposal.md` y el delta de `operaciones-inventario`. El servicio ya convierte el costo decimal de entrada a céntimos y persiste el mismo costo en partida y Kardex; el formulario debe enviar el campo de esquema `unitCostCents`. La página protegida ya obtiene el rol vigente y otros módulos (por ejemplo lotes) pasan un booleano `canCreate` hacia la barra de acciones.

## Goals / Non-Goals

**Goals:** usar un solo nombre de campo desde valores iniciales y controles dinámicos hasta el esquema; propagar `CREATE_MOVEMENT` a la barra sin exponer la matriz de permisos a componentes de tabla.

**Non-Goals:** modificar conversión de moneda, servicio transaccional, endpoint/API o la política de permisos.

## Decisions

- Mantener `unitCostCents` como nombre de dato del esquema en el campo del formulario, sus valores por defecto y los ítems agregados. Alternativa descartada: aceptar ambos nombres o transformar la carga en el cliente, porque duplicaría el contrato y ocultaría el mapeo equivocado.
- Calcular `canCreate` en la página protegida con el `session.role` vigente y pasarlo por `MovementsTable` a `MovementsTableToolbarActions`, siguiendo el patrón existente de lotes. Alternativa descartada: calcular permisos desde el cliente o depender solo del servidor; el primero duplicaría política y el segundo deja un control que no puede completar.
- Conservar intacta la validación de autorización del servidor; ocultar el control es una mejora de affordance, no un límite de seguridad.

## Risks / Trade-offs

- [Un nuevo valor inicial puede divergir de los demás campos dinámicos] → actualizar el valor inicial compartido y el botón «Agregar ítem» junto con el campo visible, y cubrirlos con regresión focalizada.
- [Un cambio solo visual podría parecer suficiente aunque falle la API] → mantener la autorización existente y verificar roles en UI además de la prueba de permisos disponible.

## Migration Plan

No requiere migración. Los movimientos previos con costo cero no se pueden reconstruir de forma segura y no se alterarán; el arreglo aplica a las nuevas entradas.
