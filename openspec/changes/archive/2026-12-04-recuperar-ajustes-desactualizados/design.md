# Design

El servicio responde con un conflicto de saldo cuando difiere de la referencia enviada en el ajuste. La comprobación sigue dentro de la transacción bloqueada. La hoja consulta el saldo y bloquea el envío hasta que la persona lo revise.

Al conservar el borrador se mantienen los campos cuyo valor difiere de la referencia anterior. Los demás campos toman el saldo nuevo y el formulario vuelve a validar el resultado. Cargar el saldo actual reemplaza ambos campos. Las acciones de revisión dejan el foco en la cantidad final y el guardado sigue siendo una acción separada.
