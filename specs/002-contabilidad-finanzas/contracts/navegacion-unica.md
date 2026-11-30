# Contrato de Navegación Única y Panel por Rol

## Propósito

Definir la interfaz entre permisos de sesión, menú y paneles de inicio. Implementa las Historias de Usuario 9, 11 y 24: catálogo fijo de siete secciones visible en el menú lateral de escritorio, sin Entidades/Documentos/Búsqueda, con un único control visible por pantalla y con el contenido restringido por rol.

## Mapa de Pantallas

| Pantalla | Único control que la abre | Visible en menú de escritorio | Roles con acceso al contenido |
|---|---|---|---|
| Panel (`dashboard`) | "Panel" en el menú; el inicio de sesión abre el mismo panel | Sí | Administrador financiero, Contador, Tesorero, Auditor |
| Resumen financiero (`resumen`) | "Resumen financiero" en el menú | Sí | Administrador financiero, Contador |
| Cuentas contables (`cuentas`) | "Cuentas contables" en el menú | Sí | Administrador financiero, Contador |
| Asientos contables (`asientos`) | "Asientos contables" en el menú | Sí | Administrador financiero, Contador |
| Pagos y cobros (`pagos`) | "Pagos y cobros" en el menú | Sí | Administrador financiero, Tesorero |
| Periodos contables (`periodos`) | "Periodos contables" en el menú | Sí | Administrador financiero |
| Reportes financieros (`reportes`) | "Reportes financieros" en el menú | Sí | Administrador financiero, Contador, Auditor |
| Entidades | Sin control de navegación | No | Ninguno |
| Documentos | Sin control de navegación | No | Ninguno |
| Búsqueda | Sin control de navegación | No | Ninguno |

Las siete primeras filas son la lista completa y ordenada del menú lateral para cualquier sesión válida. Las entradas "Entidades", "Documentos" y "Búsqueda" están prohibidas incluso si una configuración heredada las declare visibles.

## API de Componentes

- `obtenerMapaNavegacion()`: devuelve el mapa inmutable pantalla → control → visibilidad fija → roles con acceso.
- `renderizarMenu(permisos, sesion, ancho = "escritorio")`: genera las siete `OpcionMenu` del catálogo fijo; los permisos determinan el acceso al contenido y las acciones, no la visibilidad de las opciones. En escritorio el menú es permanente y en pantallas pequeñas se asocia al botón "Menú".
- `renderizarPanelInicio(sesion, datos)`: monta el panel correspondiente a `sesion.panelInicio`.
- `navegar(pantalla)`: cambia de vista solo si el rol tiene permiso; en caso contrario emite bloqueo.
- `esAccion(control)`: distingue acciones de navegación; `cargarDatos`, `restablecerDatos` y `cerrarSesion` siempre devuelven `true`.
- `validarUnicidadControles(controles)`: detecta dos controles visibles con el mismo `data-destino`.

## Paneles por Rol

| Rol | Contenido principal | Acciones visibles |
|---|---|---|
| Administrador financiero | Resumen integral, estado de periodos y asuntos prioritarios | Cargar datos, Restablecer datos, Cerrar sesión |
| Contador | Cuentas, asientos pendientes y reportes disponibles | Cerrar sesión |
| Tesorero | Pagos/cobros recientes y flujo de efectivo | Cerrar sesión |
| Auditor | Trazabilidad de movimientos, reportes e historial | Cerrar sesión |

Los paneles no contienen enlaces duplicados a secciones del menú. La localización de registros se hace con filtros propios de cada sección: cuentas por texto, tipo y estado; periodos por texto y estado; asientos por texto, estado, periodo y fechas; pagos y cobros por texto, tipo, estado y fechas; reportes por periodo.

## Atributos de Datos y Eventos

- Menú: `[data-menu="opcion"]` con `data-destino`, `data-rol`, ícono visible, texto visible y `aria-current` en la opción activa. En escritorio el contenedor `[data-menu-lateral]` está siempre visible; el botón `[data-accion="menu"]` solo existe en pantallas pequeñas.
- Panel: `[data-panel="inicio"]` con `data-panel-rol` y `[data-accion]` para acciones.
- Bloqueo: `[data-mensaje="acceso"]` con texto "Acceso no disponible" o "Sección no disponible" cuando una opción visible no es accesible para el rol.
- Evento de navegación: `navegacion:seccion-cambiada` con `detail = { pantalla, control }`.

## Expectativas de Validación

- Cada pantalla con acceso permitido tiene exactamente un control visible que la abre.
- No existen dos controles visibles, con igual o distinta etiqueta, que apunten al mismo `data-destino`.
- En escritorio se renderizan exactamente siete opciones, en el orden definido, con ícono y texto blanco sobre fondo oscuro; la opción activa queda resaltada con `aria-current`.
- El botón "Menú" no aparece en escritorio; en pantallas pequeñas abre y cierra el mismo menú de siete opciones.
- Las secciones no permitidas no se ocultan del menú: al seleccionarlas se muestra "Acceso no disponible" sin información de esa sección.
- La selección contextual de entidades ocurre en los formularios de pagos permitidos y la de documentos en los asientos, sin crear una sección navegable; los pagos no ofrecen documentos asociados.
- Los cambios de sesión vuelven a evaluar el contenido, las acciones y el panel de inmediato, sin alterar las siete etiquetas del menú.

## Restricciones

- Sin rutas nuevas, sin frameworks de enrutamiento y sin llamadas de red.
- El mapa de navegación es configuración estática, no una colección persistida.
- Las acciones de datos y cierre de sesión no cuentan como destinos de navegación.
