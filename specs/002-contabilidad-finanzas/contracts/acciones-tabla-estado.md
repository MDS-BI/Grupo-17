# Contrato de Acciones de Tabla por Estado y Estilo Común

## Propósito

Definir la interfaz entre el estado de un registro, las acciones visibles en las tablas y el estilo visual compartido, para las Historias de Usuario 3, 4, 5, 14 y 21 (FR-394 a FR-401, SC-178 a SC-185). Este contrato es la única matriz de acciones por estado de la característica.

## Forma de los Datos

```js
AccionTabla = {
  etiqueta: "Ver detalle" | "Editar" | "Aprobar" | "Eliminar" | "Anular" | "Historial" | "Marcar pagado" | "Cerrar",
  dataAccion: string,
  clase: "btn-accion",
  modificador: "neutro" | "primario" | "peligro"
}

MatrizAcciones = {
  tipo: "asiento" | "pago" | "periodo",
  estado: string,
  etiquetas: string[]
}
```

## Matriz Exacta de Acciones

| Tipo | Estado persistido o visible | Acciones exactas visibles en la tabla |
|---|---|---|
| Asiento | `borrador` | Editar, Aprobar, Eliminar, Historial |
| Asiento | `aprobado` | Ver detalle, Anular, Historial |
| Asiento | `cancelado` o `anulado` | Ver detalle, Historial |
| Pago o cobro | `pendiente` | Editar, Marcar pagado, Anular, Historial |
| Pago o cobro | `vencido` | Editar, Marcar pagado, Anular, Historial |
| Pago o cobro | `pagado` | Ver detalle, Historial |
| Pago o cobro | `anulado` | Ver detalle, Historial |
| Periodo | `abierto` | Editar, Cerrar, según permiso del rol |
| Periodo | `cerrado` | Ninguna acción: solo se muestra su estado cerrado |

- La matriz es exhaustiva: no se añaden acciones fuera de la fila correspondiente.
- El formulario de creación de asientos no incluye selector de estado: todo asiento nuevo nace en `borrador`, con número y folio automáticos; `aprobado` y `cancelado` solo se alcanzan con las acciones posteriores de esta matriz.
- Los permisos pueden quitar acciones, pero nunca añadir una acción prohibida por el estado.
- Un asiento `aprobado` nunca ofrece "Editar" ni "Eliminar", aunque exista un permiso de gestión o el periodo esté abierto.
- Un pago `pagado` o `anulado` nunca ofrece "Editar", "Marcar pagado" ni "Anular".
- Un periodo `cerrado` nunca ofrece "Editar" ni "Cerrar"; la celda de estado conserva el texto "cerrado".
- `vencido` es un estado derivado con `fechaActual = fechaHoyISO()` y usa la misma matriz que `pendiente`.

## API

Todas las funciones viven en `src/contabilidad/acciones-tabla.js`.

- `obtenerAccionesTabla(tipo, estado, permisos = [])`: devuelve la lista ordenada de `AccionTabla` de la matriz, filtrada solo por los permisos aplicables.
- `puedeMostrarAccion(tipo, estado, etiqueta, permisos = [])`: devuelve `true` solo si la etiqueta pertenece a la fila de la matriz y el permiso la permite.
- `claseAccion(modificador)`: devuelve la clase compartida `btn-accion` con el modificador correspondiente.
- `obtenerEtiquetasVisibles(tipo, estado, permisos = [])`: devuelve solo las etiquetas, para pruebas de igualdad exacta.

## Puntos de Montaje

| Elemento | Selector | Contenido |
|---|---|---|
| Fila con acciones | `[data-fila-tabla]` | Una fila por registro con `data-tipo` y `data-estado` |
| Contenedor de acciones | `[data-acciones-tabla]` | Botones derivados de `obtenerAccionesTabla` |
| Botón de acción | `button[data-accion-tabla]` | Etiqueta exacta de la matriz, `data-accion` y clase compartida |
| Estado del periodo | `[data-estado-periodo]` | Texto "abierto" o "cerrado" sin botones cuando está cerrado |

## Estilo Común

| Modificador | Uso | Token visual |
|---|---|---|
| `neutro` | Ver detalle, Historial | `--texto`, `--borde`, fondo de superficie |
| `primario` | Editar, Aprobar, Marcar pagado, Cerrar | `--primario` |
| `peligro` | Eliminar, Anular | `--error` |

- Todo botón de acción en una tabla DEBE tener `btn-accion` y un modificador de la tabla anterior.
- El tamaño de fuente, el padding, el borde, el radio y las transiciones DEBEN coincidir con los botones del resto de la aplicación.
- Ningún botón dentro de `[data-acciones-tabla]` DEBE quedarse con la apariencia predeterminada del navegador.
- El color del texto DEBE cumplir el contraste definido para el fondo correspondiente.

## Expectativas de Validación

- Para cada combinación tipo/estado de la matriz, `obtenerEtiquetasVisibles` devuelve exactamente la lista indicada.
- Las filas de asientos aprobados no contienen `Editar` ni `Eliminar`.
- Las filas de periodos cerrados no contienen `[data-accion-tabla]` con `Editar` ni `Cerrar`.
- Cada `button[data-accion-tabla]` contiene `btn-accion` y exactamente un modificador permitido.
- Las pruebas DOM comprueban que los estilos calculados de los botones de acción coinciden con los tokens de la aplicación.

## Restricciones

- Sin acciones nuevas derivadas de permisos y sin etiquetas sinónimas.
- Sin botones sin clase compartida ni estilos en línea que difieran de la paleta.
- Sin persistencia propia: la matriz se deriva del estado vigente del registro.
