# Design

La cabecera y los datos generales comparten la lectura del resumen durante la petición. Las partidas se paginan por separado y las opciones se consultan con una proyección distinta limitada al movimiento, sin depender de la página ni de los filtros activos. Las opciones usan texto del catálogo relacionado con la partida y el SKU de producto o variante para aportar contexto.

La tabla y la exportación reutilizan el mismo servicio de lectura, que resuelve el orden por producto y lote a las columnas de texto visibles. El acceso sigue sujeto a lectura de movimientos. Las consultas comprueban la empresa del movimiento, las partidas y cada relación.
