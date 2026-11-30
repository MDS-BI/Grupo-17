# Contrato de Interfaz del Panel con Gráficas

## Propósito

Definir la interfaz entre `src/components/dashboard.js`, el estado de la sesión y las gráficas SVG introducidas por la Historia de Usuario 7 (FR-035 a FR-039, FR-405 a FR-406, SC-190 a SC-191). El panel se monta dentro del `PanelInicio` correspondiente al rol (HU8), por lo que también respeta las acciones visibles del HU10 y la unicidad de controles del HU11.

## Puntos de Montaje

El panel debe renderizar, cuando exista información, los siguientes contenedores:

| Grafica | Selector | Contenido |
|---|---|---|
| Ingresos y gastos del periodo seleccionado | `[data-grafica="ingresos-gastos"]` | Barras agrupadas calculadas solo con el periodo seleccionado |
| Tendencia del resultado | `[data-grafica="resultado"]` | Línea con exactamente un punto por periodo de `2026-07` a `2026-11`; no depende del periodo seleccionado |
| Distribución de gastos por cuenta | `[data-grafica="gastos-cuenta"]` | Dona del periodo seleccionado |
| Selector de periodo | `[data-selector-periodo]` | Lista de periodos; al abrir "Resumen financiero" queda seleccionado el periodo abierto más reciente |
| Panel por rol | `[data-panel="inicio"]` | Indicadores contextuales según `sesion.panelInicio` |
| Acciones del Administrador | `[data-acciones-panel]` | `Cargar datos de ejemplo`, `Restablecer datos` y `Cerrar sesión` |

Cuando no haya datos, cada contenedor muestra un mensaje en español con `role="status"` en lugar de un SVG vacío. Los botones de acciones son `data-accion`, nunca `data-destino`.

## API del Componente

- `renderDashboard(contexto)`: recibe `{ periodos, cuentas, asientos, pagos, periodoSeleccionado, sesion, permisos }` y actualiza tarjetas, tablas, indicadores, gráficas, panel por rol y acciones permitidas. Si `periodoSeleccionado` no viene definido, usa `obtenerPeriodoInicialResumen(periodos)`.
- `obtenerPeriodoInicialResumen(periodos)`: devuelve el periodo `abierto` con `startDate` más reciente; con `TDE-002` devuelve `per-2026-11`. Si no hay periodos abiertos, devuelve `null` y se muestra el estado vacío definido.
- `crearGraficaBarras(serie)`: devuelve un elemento SVG para `SerieIngresosGastos`.
- `crearGraficaLinea(serie)`: devuelve un elemento SVG para `SerieResultado`.
- `crearGraficaDona(serie)`: devuelve un elemento SVG para `DistribucionGastos`.
- `mostrarEstadoVacio(mensaje)`: devuelve el nodo de texto accesible para estados vacíos.

Las funciones de gráfica son puras respecto a los datos de entrada: no mutan el estado ni escriben en `sessionStorage`.

## Forma de las Series

```js
// SerieIngresosGastos del periodo seleccionado
[{ periodoId, etiqueta, ingresosCentavos, gastosCentavos }]

// SerieResultado para "Tendencia del resultado"
[{ periodoId, etiqueta, resultadoCentavos }]

// DistribucionGastos del periodo seleccionado
[{ cuentaId, codigo, nombre, gastoCentavos, porcentaje }]
```

Los importes llegan en centavos; la conversión a CLP con formato chileno sin decimales ocurre al construir etiquetas y tooltips mediante `formatearCLP`.

## Atributos de Datos y Accesibilidad

- Cada barra/punto/segmento incluye `data-periodo` o `data-cuenta-id` y `data-valor-centavos`.
- Cada SVG incluye `role="img"` y `aria-label` en español; el label de la dona indica el periodo seleccionado.
- Los colores se toman de los tokens definidos en `styles.css`; no se usan colores que dependan de librerías externas.

## Eventos

- El selector de periodo emite `contabilidad:periodo-cambiado` con `detail = { periodoId }`.
- Al recibir el evento, `renderDashboard` recalcula tarjetas, tablas, indicadores y las series del periodo seleccionado, vuelve a montar los contenedores y conserva la serie de "Tendencia del resultado" con los cinco periodos; no se recarga la página.
- Con `TDE-002`, la tendencia del resultado es `-$35.000`, `$38.000`, `-$10.000`, `$12.000` y `-$40.000` para `2026-07`, `2026-08`, `2026-09`, `2026-10` y `2026-11`.
- Ninguna tarjeta, tabla ni gráfica del resumen financiero, salvo "Tendencia del resultado", conserva valores de un periodo distinto al seleccionado.

## Panel por Rol y Acciones

| Rol | `sesion.panelInicio` | Énfasis del panel |
|---|---|---|
| Administrador financiero | `integral` | Resumen integral, estado de periodos, asuntos prioritarios y acciones de semilla |
| Contador | `contable` | Cuentas, asientos pendientes y reportes disponibles |
| Tesorero | `tesoreria` | Pagos/cobros recientes y flujo de efectivo |
| Auditor | `auditoria` | Trazabilidad, reportes e historial en solo lectura |

- El selector de periodo del "Resumen financiero" se inicializa con el periodo abierto más reciente por fecha de inicio; con `TDE-002` el valor inicial es `per-2026-11`.
- El panel no incluye accesos a Entidades, Documentos ni Búsqueda.
- Los controles de cargar datos, restablecer datos y cerrar sesión no cuentan como navegación duplicada.
- Al cerrar sesión, `renderDashboard` deja de montar el panel y la aplicación vuelve al formulario de acceso.

## Restricciones

- Sin llamadas de red, sin frameworks y sin librerías de gráficas.
- Sin importes crudos con aritmética de punto flotante en la vista.
- Los mensajes de estado vacío incluyen los casos: sin periodos, sin movimientos aprobados y sin gastos en el periodo.
- Las gráficas se ocultan detrás de estados vacíos; nunca muestran una serie vacía como si fuera un resultado válido.
- "Tendencia del resultado" no se filtra por el selector de periodo del resumen.
