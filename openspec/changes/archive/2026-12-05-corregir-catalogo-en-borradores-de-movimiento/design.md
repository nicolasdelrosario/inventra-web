# Design

El servidor comprueba las referencias de la empresa dentro de la transacción y bloquea las variantes consultadas en orden estable. Los conflictos identifican el campo y la referencia que envió el cliente. El producto o la variante ajenos se tratan como referencias ausentes.

El cliente aplica el conflicto solo tras verificar la clave y comprobar que la referencia pertenece a la solicitud. El aviso acompaña a la selección mientras permanezca en el borrador. Si el selector de variante está deshabilitado porque el producto carece de alternativas, el foco pasa al selector de producto de esa partida.

La corrección conserva las cantidades, las demás partidas y los datos generales. Al cambiar una referencia, se limpian el lote y el costo ligados a la anterior según las reglas existentes.
