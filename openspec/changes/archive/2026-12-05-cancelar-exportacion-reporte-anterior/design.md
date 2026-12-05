# Design

La exportación interactiva pertenece al enlace de la consulta aplicada. La misma señal de cancelación se usa en la descarga y en la comprobación posterior de la sesión. Se cancela al desmontar ese enlace, incluso si ya se recibió el cuerpo. La página de resultados conserva el enlace mientras la paginación usa la misma consulta.
