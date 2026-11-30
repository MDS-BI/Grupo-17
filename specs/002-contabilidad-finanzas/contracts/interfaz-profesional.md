# Contrato de Interfaz Profesional del Módulo

## Propósito

Definir paleta, íconos, tablas ordenables, confirmaciones, estados mínimos de vista, menú adaptable y estilo de botones de acción para las Historias de Usuario 21 y 24 (FR-284 a FR-313, FR-391, FR-393, FR-401, SC-122 a SC-135, SC-146, SC-175, SC-177, SC-185).

## Forma de los Datos

```js
InterfazConfig = {
  paleta: { primario, exito, error, advertencia, informacion, texto, fondo },
  iconos: { [seccion]: "caracter-o-svg" },
  ordenTabla: { columna, sentido: "asc" | "desc" },
  mensaje: { tipo: "exito" | "error" | "advertencia" | "informacion", texto },
  estadoVista: { estado: "cargando" | "vacio" | "error", texto }
}
```

## API

Todas las funciones viven en `src/contabilidad/interfaz-config.js`.

- `ordenarRegistros(registros, columna, sentido, tipo)`: devuelve una copia ordenada por fecha ISO, centavos o estado; no muta la entrada.
- `confirmarEliminacion(mensaje)`: muestra `window.confirm`; `false` cancela sin cambios.
- `mostrarMensaje(tipo, texto)`: escribe en `[data-mensaje="global"]`, aplica `dataset.tipo` y oculta el contenedor con texto vacío.
- `estadoVista(vista, estado, mensaje)`: aplica en `[data-estado-vista]` los estados mínimos `cargando` (texto exacto "Cargando…"), `vacio` (sin registros) y `error` (falló la lectura), sin sustituir unos por otros y sin un estado persistente «Listo.».
- `obtenerOpcionesMenu(sesion, ancho)`: devuelve siempre las siete secciones fijas en el mismo orden para menú amplio y drawer móvil; los permisos efectivos solo determinan `puedeAcceder` y las acciones dentro de cada sección. En escritorio el menú es permanente y en pantallas pequeñas se controla con "Menú".
- `IDENTIDAD_EMPRESA` y `NOMBRE_EMPRESA`: identidad corporativa fija, sin override persistente ni formulario de configuración.
- `PALETA_ESTADOS` y `paleta`: fuente única para insignias de estado y tokens semánticos `--exito`, `--advertencia`, `--informacion`, `--error`.

## Puntos de Montaje

| Elemento | Selector | Contenido |
|---|---|---|
| Mensajes | `[data-mensaje]`, `[data-mensaje="global"]` | Confirmaciones de éxito, error, advertencia e información |
| Estado de vista | `[data-estado-vista]` | `Cargando…`, lista vacía o error de lectura según corresponda; no existe un mensaje persistente «Listo.» |
| Encabezado de sección | `[data-icono-seccion]` | SVG Lucide consistente con el menú |
| Columnas ordenables | `[data-ordenar]` | Encabezado clicable con `aria-sort` e indicador visual |
| Confirmación de eliminación | `[data-confirmar-eliminacion]` | Cancelar y confirmar antes de eliminar, inactivar o anular |
| Menú lateral | `[data-menu-lateral]` | Siempre visible en escritorio, con siete opciones, ícono y texto blanco sobre fondo oscuro y opción activa resaltada |
| Menú móvil | `[data-menu-movil]` | Mismas siete secciones del menú amplio, abiertas con `[data-accion="menu"]` en pantallas pequeñas |
| Acciones de tabla | `[data-acciones-tabla]` | Botones con `btn-accion` y modificador definido en `contracts/acciones-tabla-estado.md` |

## Comportamiento

- Toda vista que lea datos muestra "Cargando…" durante la lectura, un mensaje claro cuando no hay registros y un mensaje de error cuando la lectura falla; el estado vacío no sustituye al error ni al estado de carga, y la parte superior de las páginas no muestra un banner persistente «Listo.».
- La paleta y el significado de colores son idénticos en todas las pantallas.
- Toda fecha visible sin hora usa `dd/mm/aaaa`; toda marca visible con hora, incluida la auditoría, usa `dd/mm/aaaa hh:mm`; las cadenas ISO quedan solo en almacenamiento y comparaciones.
- El campo RUT se formatea al escribir y al pegar con puntos y guion, y acepta indistintamente `K` y `k`.
- La identidad corporativa es fija: no existe formulario, override ni opción de menú para cambiarla.
- El texto de la sección siempre acompaña al ícono; si falla el ícono, el texto sigue siendo comprensible.
- Ordenar fechas respeta cronología ISO, montos respeta centavos y estados respeta el orden definido.
- Ordenar no muta registros ni permisos.
- Guardar válido muestra éxito; guardar inválido nunca muestra éxito.
- Eliminar permitido requiere confirmación previa y muestra confirmación posterior; cancelar no elimina.
- El menú móvil conserva las siete secciones del menú amplio y se cierra al navegar.
- En escritorio el menú lateral no depende del botón "Menú"; ese botón solo aparece en pantallas pequeñas.
- Las acciones de tabla comparten clase, tipografía, borde, radio, padding y tokens de color con los botones del resto de la aplicación; ningún botón usa la apariencia predeterminada del navegador.

## Restricciones

- Sin librerías de UI o íconos.
- Sin nuevas opciones de menú.
- Sin cambios en reglas de negocio, permisos ni datos financieros.
