# Design

El servicio reutiliza la transacción de lectura repetible para consultar los datos del producto y sus relaciones. La vista solicita los saldos en esa misma transacción únicamente cuando la sesión tiene permiso de stock. La cabecera y las tarjetas se renderizan a partir de ese resultado compartido.
