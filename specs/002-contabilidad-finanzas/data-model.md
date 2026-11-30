# Modelo de Datos: Módulo de Contabilidad y Finanzas

**Especificación base**: [001-erp-base-module/data-model.md](../001-erp-base-module/data-model.md) (no se modifica)
**Diagrama ER**: [er-diagram.md](er-diagram.md)

## Resumen

Este módulo añade contabilidad por partida doble sobre el módulo base. Reutiliza `Entity` (terceros: clientes, proveedores, bancos), `Document` (documentos de origen, p. ej., facturas) y `ModuleConfig` (etiquetas y ciclo de vida), y agrega ocho entidades persistentes: `CuentaContable`, `AsientoContable`, `LineaAsiento`, `Pago`, `PeriodoContable`, `Usuario`, `Rol` y `RegistroActividad`, además de una `Sesion` activa como máximo.

`Usuario` identifica a los cuatro usuarios de prueba mediante RUT, contraseña y rol. `Rol` define el panel de inicio, la matriz de `permisos` y las acciones globales disponibles. `RegistroActividad` conserva la trazabilidad inmutable de creación, edición y anulación de asientos y pagos, con usuario, rol, fecha, hora y campos modificados. Las Historias de Usuario 7 a 29 también introducen conceptos derivados que no se persisten como colecciones independientes: `PermisoRol`, `OpcionMenu`, `PanelInicio`, `DatosEjemplo`, `EstadoInicial`, `DestinoNavegacion`, `ControlAccion`, `EstadoPago`, `ResumenPagos`, `ReporteFinanciero`, `SaldoContable`, `CierrePeriodo`, `AlertaPago`, `ResumenAlerta`, `ArchivoReporte`, `MovimientosPorPeriodo`, `ListadoFiltrado`, `TablaOrdenable`, `IdentidadCorporativa`, `PantallaAcceso`, `FormularioAcceso`, `MenuLateral`, `IdentificacionUsuario`, `ImporteFormateado`, `FormularioVisible`, `ListadoPrincipal`, `ControlFiltro`, `FilaTotales`, `MensajeListaVacia`, `FechaFormateada`, `FechaHoraFormateada`, `RutFormateado`, `LibroMayorAgrupado`, `SerieResultadoPorPeriodo` y `FiltroPorPagina`.

Cada movimiento económico se registra como un asiento con dos o más líneas cuyos débitos y créditos deben sumar igual (partida doble). Un `Document` puede originar un asiento; un `Pago` puede generar y referenciar su asiento en el libro mayor. Todo importe se almacena como entero en centavos y se formatea en CLP solo en la capa de presentación.

## Entidades Base Reutilizadas

| Entidad base | Papel en este módulo |
|---|---|
| Entity | Tercero o auxiliar: cliente, proveedor, banco, acreedor. `entity_id` se usa como FK auxiliar en cuentas, líneas y pagos; se selecciona de forma contextual dentro de los formularios permitidos, sin sección navegable propia |
| Document | Documento origen que genera asientos (p. ej., factura de venta o compra). Se referencia mediante `sourceDocumentId`; no se asocia a pagos o cobros en el MVP y no tiene sección navegable propia |
| ModuleConfig | Adaptación del módulo: `labels` (p. ej., `document: "Factura"`), `customFields` y `statusLifecycle` de asientos y pagos |

## Entidad: Usuario (acceso de demostración) — MVP

Usuario ficticio y determinista que representa a una persona del área financiera. Sustituye el nombre genérico `UsuarioDemo` usado en la especificación; la semilla crea exactamente cuatro registros, uno por rol.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| rut | string | PK | RUT canónico con formato chileno puntuado (p. ej., `11.111.111-1`) | Obligatorio, único. Se formatea automáticamente al escribir y al pegar; la autenticación acepta también el RUT sin puntos ni guion |
| rutNormalizado | string | UK | RUT sin puntos ni guion, con `k` minúscula cuando corresponda | Obligatorio, derivado de `rut`, único. Es la forma usada para comparar credenciales; `K` y `k` se tratan como el mismo dígito verificador |
| nombre | string | — | Nombre visible del usuario de prueba | Obligatorio, no vacío |
| contraseña | string | — | Credencial fija de demostración | Obligatorio, sensible a mayúsculas. Solo se compara localmente; no se muestra en la interfaz ni se registra en consolas |
| rol_id | string | FK → Rol (`id`) | Rol asignado al usuario | Obligatorio. Al eliminar el rol se aplica `RESTRICT`; los roles de la semilla no se eliminan |
| activo | boolean | — | Habilitación del usuario para autenticarse | Por defecto `true`; si es `false`, el acceso válido muestra "Usuario inactivo. Contacta al administrador." y no crea `Sesion` |

**Usuarios de la semilla**:

| Rol | RUT | Contraseña | Panel de inicio esperado |
|---|---|---|---|
| Administrador financiero | `11.111.111-1` | `Admin2026!` | Resumen integral, periodos y asuntos prioritarios |
| Contador | `22.222.222-2` | `Contador2026!` | Cuentas, asientos y reportes contables |
| Tesorero | `33.333.333-3` | `Tesorero2026!` | Pagos, cobros y flujo de efectivo |
| Auditor | `44.444.444-4` | `Auditor2026!` | Trazabilidad, reportes e historial |

> Las credenciales son ficticias y existen únicamente para la demostración frontend. No constituyen un mecanismo de seguridad real.

## Entidad: Rol (perfil de acceso) — MVP

Categoría de acceso que determina el panel inicial, las opciones visibles del menú y las acciones permitidas. La semilla crea los roles `administrador`, `contador`, `tesorero` y `auditor`.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| id | string | PK | Identificador estable del rol | Obligatorio, único: `administrador`, `contador`, `tesorero`, `auditor` |
| nombre | string | — | Etiqueta visible del rol | Obligatorio: `Administrador financiero`, `Contador`, `Tesorero`, `Auditor` |
| panelInicio | string | — | Clave del panel presentado tras autenticarse | Obligatorio: `integral`, `contable`, `tesoreria`, `auditoria` |
| permisos | PermisoRol[] | — | Matriz de acceso por sección | Obligatoria, una entrada por sección del dominio. Define el acceso al contenido y a las acciones; no oculta las siete secciones fijas del menú lateral |
| accionesPanel | string[] | — | Acciones globales disponibles en el panel | Obligatorio. `cerrarSesion` para los cuatro roles; `cargarDatos` y `restablecerDatos` solo para `administrador` |

### Objeto de Valor: PermisoRol

`PermisoRol` se embebe dentro de `Rol.permisos`; no se persiste como colección independiente. Se copia a `Sesion.permisos` al iniciar sesión para que un cambio de rol no altere permisos en una sesión abierta.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| seccion | string | — | Sección gobernada | Obligatoria: `panel`, `cuentas`, `asientos`, `pagos`, `periodos`, `reportes`, `entidades`, `documentos`, `busqueda`, `datosDemo` |
| acceso | string | — | Nivel de acceso | Obligatorio: `gestionar`, `registrarConsultar`, `consultar`, `ver`, `noDisponible` |
| acciones | string[] | — | Acciones habilitadas | Derivado de `acceso`: `crear`, `editar`, `eliminar`, `cambiarEstado`, `consultarCerrarPeriodo`. Vacío para `noDisponible`, `ver` y `consultar` |
| visibleEnMenu | boolean | — | Indica si la sección pertenece al catálogo fijo del menú | Derivado: `true` para las siete secciones principales y `false` para `noDisponible` y para las secciones excluidas `entidades`, `documentos`, `busqueda`; no controla la visibilidad del menú lateral por rol |

**Matriz resultante**:

| Sección | Administrador financiero | Contador | Tesorero | Auditor |
|---|---|---|---|---|
| Panel de inicio del rol | Ver | Ver | Ver | Ver |
| Cuentas contables | Gestionar | Gestionar | No disponible | No disponible |
| Asientos contables | Gestionar | Gestionar | No disponible | No disponible |
| Pagos y cobros | Gestionar | No disponible | Registrar y consultar | No disponible |
| Periodos contables | Gestionar, consultar y cerrar | No disponible | No disponible | No disponible |
| Reportes financieros | Consultar | Consultar | No disponible | Consultar |
| Entidades | No disponible | No disponible | No disponible | No disponible |
| Documentos | No disponible | No disponible | No disponible | No disponible |
| Búsqueda | No disponible | No disponible | No disponible | No disponible |
| Acciones de datos de ejemplo | Cargar y restablecer | No disponible | No disponible | No disponible |
| Cerrar sesión | Disponible | Disponible | Disponible | Disponible |

## Entidad: RegistroActividad (trazabilidad de movimientos) — MVP

Colección append-only que documenta quién creó, editó o anuló un asiento o pago. Cada evento se escribe solo después de una operación exitosa y con cambios reales; no se actualiza ni se elimina desde la interfaz. La semilla genera eventos deterministas y el restablecimiento devuelve la colección a ese estado inicial sin huérfanos.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| id | string | PK | Identificador único del evento | Obligatorio, generado de forma determinista en la semilla |
| fechaHora | string | — | Marca ISO de cuando ocurrió la acción | Obligatoria; en la semilla deriva de la marca fija `MARCA`. Se persiste en ISO y se presenta como `dd/mm/aaaa hh:mm` |
| accion | string | — | Tipo de acción registrada | Obligatoria: `crear`, `editar`, `anular` |
| tipoMovimiento | string | — | Dominio del movimiento afectado | Obligatorio: `asiento`, `pago` |
| movimientoId | string | — | Identificador del asiento o pago | Obligatorio; se resuelve junto con `tipoMovimiento` |
| numero | string | — | Número visible del movimiento al ocurrir el evento | Obligatorio para presentación; copia del folio/número vigente |
| usuarioRut | string | FK → Usuario (`rut`) | Usuario responsable | Obligatorio; `RESTRICT` |
| usuarioNombre | string | — | Nombre copiado del usuario en el momento del evento | Obligatorio; conserva la identidad histórica |
| rolId | string | FK → Rol (`id`) | Rol vigente al ejecutar la acción | Obligatorio; `RESTRICT` |
| rolNombre | string | — | Nombre del rol copiado en el evento | Obligatorio; conserva el contexto histórico |
| camposModificados | CampoModificado[] | — | Descripción de los cambios reales | Obligatorio; debe contener al menos un elemento cuando `accion = editar`; vacío para `crear` y `anular` |

### Objeto de Valor: CampoModificado

| Campo | Tipo | Descripción | Restricciones |
|---|---|---|---|
| campo | string | Nombre del campo modificado | Obligatorio, visible en español en la interfaz |
| valorAnterior | any | Valor antes del cambio | Obligatorio para `editar`; se normaliza para presentación |
| valorNuevo | any | Valor después del cambio | Obligatorio para `editar`; distinto de `valorAnterior` |

**Reglas de auditoría**:

- Los eventos se ordenan por `fechaHora` descendente y se filtran por `tipoMovimiento`, `accion` y `usuarioRut`.
- La consulta consolidada y el historial por movimiento son de solo lectura y solo para el Auditor, dentro de "Reportes financieros".
- No se genera evento en operaciones rechazadas, no-op, segunda anulación ni exportaciones.
- Un movimiento anulado conserva sus eventos; no se sobrescribe el historial al editarlo nuevamente.
- La eliminación física de un borrador con eventos asociados se bloquea; se ofrece anulación lógica para conservar la trazabilidad.
- El restablecimiento limpia y vuelve a sembrar `RegistroActividad` de forma atómica con el resto del módulo.

## Entidad: Sesion (estado de autenticación) — MVP

Representa el acceso vigente en la sesión del navegador. Existe como máximo un registro de sesión activa y se elimina al cerrar sesión.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| id | string | PK | Identificador del registro de sesión | Obligatorio, generado al iniciar sesión |
| usuarioRut | string | FK → Usuario (`rut`) | Usuario autenticado | Obligatorio. `RESTRICT`: los usuarios de prueba no se eliminan durante la sesión |
| rolId | string | FK → Rol (`id`) | Rol vigente | Obligatorio. Se copia al autenticar; un cambio de rol exige cerrar sesión |
| permisos | PermisoRol[] | — | Copia inmutable de `Rol.permisos` | Obligatoria; define el menú y las acciones hasta el cierre de sesión |
| panelInicio | string | — | Copia de `Rol.panelInicio` | Obligatoria; evita consultar el catálogo de roles en cada render |
| estado | string | — | `autenticada` o `cerrada` | Obligatorio. `cerrada` equivale a ausencia de sesión y no habilita ningún panel |
| iniciadaEn | string | — | Marca de tiempo ISO de inicio de sesión | Obligatorio |

## Entidad: CuentaContable (plan de cuentas) — MVP

Catálogo jerárquico de cuentas del libro mayor. Cada cuenta acumula el saldo resultante de las líneas de asiento que la referencian.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| id | string | PK | Identificador interno único de la cuenta | Obligatorio, generado automáticamente |
| code | string | UK | Código contable ordenable (p. ej., `1010`, `1.01.01`) | Obligatorio, no vacío, único en el plan |
| name | string | — | Nombre de la cuenta (p. ej., Caja, Bancos, Ventas) | Obligatorio, no vacío |
| description | string | — | Descripción libre de la cuenta para el detalle del plan | Opcional; se normaliza sin espacios laterales y no supera 500 caracteres |
| type | string | — | Tipo de cuenta que define el saldo normal: `activo`, `pasivo`, `patrimonio`, `ingreso`, `gasto` | Obligatorio, valor del conjunto cerrado |
| parent_id | string | FK → CuentaContable | Cuenta padre para la jerarquía | Opcional; debe referenciar una cuenta existente; no debe formar ciclos. Al eliminar la cuenta padre se aplica `RESTRICT` |
| isLeaf | boolean | — | Indica si la cuenta admite líneas de asiento | Obligatorio; solo las cuentas hoja (`true`) reciben líneas |
| entity_id | string | FK → Entity (`entity_id`) | Auxiliar del tercero cuando la cuenta es de detalle (p. ej., cuenta por cobrar de un cliente) | Opcional; al eliminar la entidad se aplica `SET NULL` y la cuenta se conserva |
| normalBalance | string | — | Saldo normal derivado de `type`: `debit` para activo/gasto, `credit` para pasivo/patrimonio/ingreso | Obligatorio, derivado, solo lectura |
| status | string | — | Estado de la cuenta: `activa`, `inactiva` | Opcional, texto libre o ciclo de vida por ModuleConfig. Una cuenta con líneas o hijas no se elimina: se marca `inactiva` |
| createdAt | string | — | Marca de tiempo de creación | Obligatorio |
| updatedAt | string | — | Marca de última modificación | Obligatorio |

## Entidad: AsientoContable (cabecera de asiento) — MVP

Cabecera de un registro contable en el diario. Agrupa las líneas, fija fecha y periodo, y almacena los totales para verificación de balance.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| id | string | PK | Identificador interno único del asiento | Obligatorio, generado automáticamente |
| series | string | — (UK compuesta) | Serie del asiento (p. ej., `AJ`, `DI`) que agrupa folios consecutivos | Opcional; forma parte de `UNIQUE(series, folio)`. Si está vacía se normaliza a cadena vacía para la unicidad |
| folio | number | — (UK compuesta) | Folio consecutivo; con la serie forma el número oficial (`DI-1001`) | Obligatorio, entero positivo, único en combinación `(series, folio)` |
| date | string | — | Fecha del asiento en formato YYYY-MM-DD | Obligatorio, fecha de calendario válida, dentro de un periodo abierto |
| period_id | string | FK → PeriodoContable | Periodo contable al que pertenece el asiento | Obligatorio, debe referenciar un periodo existente. Al eliminar el periodo se aplica `RESTRICT` |
| concept | string | — | Glosa o descripción del asiento | Obligatorio, no vacío |
| sourceDocumentType | string | — | Tipo de documento origen: `document` u otro módulo | Opcional; requerido cuando se usa `sourceDocumentId` |
| sourceDocumentId | string | FK → Document (`id`) | Documento base que origina el asiento | Opcional; debe referenciar un documento existente. `RESTRICT` al eliminar el documento |
| entity_id | string | FK → Entity (`entity_id`) | Tercero relacionado con el asiento | Opcional; al eliminar la entidad se aplica `SET NULL` |
| totalDebit | integer | — | Suma de los débitos de sus líneas, en centavos | Obligatorio, entero no negativo; exactamente igual a `totalCredit`; se recalcula desde las líneas |
| totalCredit | integer | — | Suma de los créditos de sus líneas, en centavos | Obligatorio, entero no negativo; exactamente igual a `totalDebit`; se recalcula desde las líneas |
| currency | string | — | Código de moneda de los importes; en el MVP siempre `CLP` | Obligatorio en el MVP; valor fijo `CLP` |
| status | string | — | Estado: `borrador`, `aprobado`, `cancelado` | Obligatorio para asientos creados por el usuario; el formulario de alta no ofrece selector y el valor inicial es siempre `borrador`. ModuleConfig puede renombrar etiquetas, pero no eliminar el estado inicial. Solo `borrador` admite borrado físico; aprobados/cancelados se anulan lógicamente |
| notes | string | — | Notas u observaciones libres | Opcional |
| createdAt | string | — | Marca de tiempo de creación | Obligatorio |
| updatedAt | string | — | Marca de última modificación | Obligatorio |

## Entidad: LineaAsiento (línea de asiento) — MVP

Movimiento individual de un asiento contra una cuenta del plan. Implementa la regla de partida doble: cada línea lleva el monto en débito o en crédito, nunca en ambos.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| id | string | PK | Identificador interno único de la línea | Obligatorio, generado automáticamente |
| asiento_id | string | FK → AsientoContable (`id`) | Asiento al que pertenece la línea | Obligatorio, debe referenciar un asiento existente; CASCADE al borrar físicamente un asiento en borrador |
| cuenta_id | string | FK → CuentaContable (`id`) | Cuenta afectada por el movimiento | Obligatorio, debe referenciar una cuenta hoja `isLeaf = true` y `status = activa`; RESTRICT al eliminar la cuenta |
| concept | string | — | Glosa de la línea (hereda la del asiento si está vacía) | Opcional |
| debit | integer | — | Importe en débito, en centavos | Opcional, entero no negativo; exactamente uno de `debit` o `credit` debe ser mayor que cero |
| credit | integer | — | Importe en crédito, en centavos | Opcional, entero no negativo; exactamente uno de `debit` o `credit` debe ser mayor que cero |
| entity_id | string | FK → Entity (`entity_id`) | Auxiliar del tercero en la línea (p. ej., factura de un cliente) | Opcional; al eliminar la entidad se aplica `SET NULL` |
| createdAt | string | — | Marca de tiempo de creación | Obligatorio |
| updatedAt | string | — | Marca de última modificación | Obligatorio |

## Entidad: Pago (registro de cobro o desembolso) — MVP

Movimiento financiero de dinero contra un tercero: cobro a un cliente o pago a un proveedor. Opcionalmente genera el asiento contable correspondiente y nunca se asocia a documentos. La Historia de Usuario 12 incorpora la fecha de vencimiento y un único campo de estado `pendiente`/`pagado`/`anulado`, del que se deriva el estado visible `vencido`.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| id | string | PK | Identificador interno único del pago | Obligatorio, generado automáticamente |
| numero | string | UK | Número oficial del pago derivado de serie y folio | Obligatorio, no vacío, único |
| series | string | — (UK compuesta) | Serie del pago (p. ej., `COB`, `PAG`) | Opcional; forma parte de `UNIQUE(series, folio)`. Si está vacía se normaliza a cadena vacía para la unicidad |
| folio | number | — (UK compuesta) | Folio consecutivo del pago | Obligatorio, entero positivo, único en combinación `(series, folio)` |
| tipo | string | — | Tipo de operación: `cobro` (entrada de dinero) o `pago` (salida de dinero) | Obligatorio, valor del conjunto cerrado; por defecto `pago` |
| date | string | — | Fecha del pago en formato YYYY-MM-DD | Obligatorio, fecha de calendario válida |
| fechaVencimiento | string | - | Fecha límite para considerar el movimiento como pagado | Obligatoria, fecha válida YYYY-MM-DD. No puede ser anterior a `date`; si es anterior, se rechaza con el mensaje claro "La fecha de vencimiento no puede ser anterior a la fecha del pago o cobro." Es la base para derivar `vencido` cuando el pago está pendiente y la fecha de vencimiento ya pasó |
| entity_id | string | FK → Entity (`entity_id`) | Tercero pagado o que realiza el cobro | Obligatorio, debe referenciar una entidad existente; `RESTRICT` al eliminar la entidad |
| ~~document_id~~ | — | — | No aplica: los pagos no conservan documento asociado | Excluido por FR-015; no debe generarse ni validarse; solo existe el vínculo opcional a `asiento_id` |
| asiento_id | string | FK, UK → AsientoContable (`id`) | Asiento generado por el pago (1:1 opcional) | Opcional, único; debe referenciar un asiento existente; SET NULL al eliminar el asiento |
| amount | integer | — | Importe pagado en la moneda configurada, en centavos | Obligatorio, entero mayor que cero |
| currency | string | — | Código de moneda; en el MVP siempre `CLP` | Obligatorio en el MVP; valor fijo `CLP` |
| method | string | — | Medio de pago: `efectivo`, `transferencia`, `cheque`, `tarjeta` | Opcional, valor del conjunto cerrado |
| status | string | — | Único campo de estado: `pendiente`, `pagado`, `anulado` | Obligatorio. `vencido` no se captura: se deriva en `EstadoPago` cuando un pendiente supera `fechaVencimiento` |
| notes | string | — | Notas u observaciones libres | Opcional |
| createdAt | string | — | Marca de tiempo de creación | Obligatorio |
| updatedAt | string | — | Marca de última modificación | Obligatorio |

> Migración de estados: los valores heredados `aplicado` se normalizan a `pagado`, y los heredados `cancelado` o `anulado = true` se normalizan a `status = anulado` en el mismo campo de estado. `vencido` nunca se persiste; se deriva para pagos con `status = pendiente`. Un pago con `status = anulado` permanece consultable pero se excluye de totales vigentes, resumen y alertas.

## Entidad: PeriodoContable (periodo fiscal) — MVP

Ventana de tiempo (mes, trimestre o año) en la que se registran asientos. Los asientos no pueden crearse en periodos cerrados.

| Campo | Tipo | Clave | Descripción | Restricciones |
|---|---|---|---|---|
| id | string | PK | Identificador interno único del periodo | Obligatorio, generado automáticamente |
| name | string | UK | Nombre visible (p. ej., `2026-01`, Enero 2026) | Obligatorio, no vacío, único |
| startDate | string | — | Fecha de inicio en formato YYYY-MM-DD | Obligatorio, fecha de calendario válida |
| endDate | string | — | Fecha de fin en formato YYYY-MM-DD | Obligatorio, válida y igual o posterior a `startDate` |
| status | string | — | Estado: `abierto`, `cerrado` | Obligatorio, valor del conjunto cerrado. Un periodo con asientos no se elimina: se cierra |
| createdAt | string | — | Marca de tiempo de creación | Obligatorio |
| updatedAt | string | — | Marca de última modificación | Obligatorio |

## Reglas de Validación

### Usuario

- `rut`, `rutNormalizado`, `nombre`, `contraseña` y `rol_id` son obligatorios.
- `rut` se almacena en formato puntuado y su forma normalizada sin puntos ni guion es única.
- El campo RUT inserta puntos y guion mientras se escribe (`111111111` → `11.111.111-1`) y al pegar un valor con o sin puntos y guion; `K` y `k` se aceptan y normalizan a la misma identidad.
- Se aceptan RUT con 7 u 8 dígitos y dígito verificador numérico o `K`/`k`; no se valida autenticidad fuera del listado de usuarios de prueba.
- La comparación de contraseñas distingue mayúsculas y minúsculas; un RUT inexistente y una contraseña incorrecta producen el mismo mensaje: "RUT o contraseña incorrectos".
- Si `activo === false`, el acceso con credenciales válidas muestra "Usuario inactivo. Contacta al administrador." y no crea `Sesion`.
- Si no existe un `Rol` para `rol_id`/`rolId`, el acceso con credenciales válidas muestra "El usuario no tiene un rol válido asignado." y no crea `Sesion`.
- Si falta RUT o contraseña, se indica qué dato falta y no se abre ningún panel.
- Los cuatro usuarios de la semilla no se eliminan ni se editan durante la demostración.

### Rol y PermisoRol

- `id`, `nombre`, `panelInicio`, `permisos` y `accionesPanel` son obligatorios.
- Debe existir exactamente una entrada de `PermisoRol` por sección del dominio.
- `cerrarSesion` está disponible para los cuatro roles; `cargarDatos` y `restablecerDatos` solo para `administrador`.
- Las secciones `entidades`, `documentos` y `busqueda` siempre tienen `acceso = noDisponible` y `visibleEnMenu = false`.
- El Auditor solo obtiene `consultar` en `reportes` y `ver` en `panel`; su matriz no contiene acciones de modificación.
- Un cambio de rol requiere cerrar sesión y autenticarse nuevamente.

### Sesión

- Solo puede existir una sesión con `estado = autenticada` por navegador.
- La autenticación copia `rolId`, `panelInicio` y `permisos` desde `Rol` para que los permisos queden fijos durante la sesión.
- Cerrar sesión elimina el registro de sesión y bloquea cualquier panel posterior sin nueva autenticación.
- La sesión se persiste únicamente en `sessionStorage` a través de la capa centralizada.

### Cuenta contable

- Un `code` y un `name` no vacíos son obligatorios; el código es único en el plan.
- `type` debe pertenecer al conjunto `activo`, `pasivo`, `patrimonio`, `ingreso`, `gasto`; `normalBalance` se deriva de él.
- `parent_id`, cuando existe, debe apuntar a una cuenta existente y no debe crear ciclos.
- Solo cuentas hoja (`isLeaf = true`) y activas pueden recibir líneas de asiento.
- Una cuenta con líneas o con cuentas hijas no se elimina: se marca `inactiva`.

### Asiento contable

- Un asiento debe incluir `folio` entero positivo generado automáticamente; con `series` forma el número oficial (p. ej., `DI-1001`). La unicidad es compuesta: `UNIQUE(series, folio)`; si `series` está vacía se normaliza a cadena vacía para la comparación.
- El formulario de creación de asientos no permite capturar `status`; todo asiento nuevo se persiste con `status = borrador` y solo cambia de estado mediante las acciones de aprobación o anulación definidas.
- Un asiento debe incluir al menos dos líneas.
- La suma de `debit` debe ser exactamente igual a la suma de `credit` en todas sus líneas; los totales se recalculan en centavos y se almacenan en `totalDebit` y `totalCredit` con igualdad exacta, sin tolerancia.
- Cada línea debe llevar importe en débito o en crédito, nunca ambos ni ninguno (el monto debe ser mayor que cero en uno de los dos).
- La fecha debe caer dentro de un `PeriodoContable` con `status = abierto`; los periodos cerrados rechazan asientos nuevos o modificaciones.
- Un asiento con `sourceDocumentId` debe referenciar un `Document` existente. Al eliminar el documento se aplica `RESTRICT`: no se borra un documento con asientos asociados.
- Un asiento `aprobado` no admite cambios en sus líneas; `cancelado` debe conservar su registro para auditoría (anulación lógica, no borrado físico).
- Solo un asiento en `borrador` puede eliminarse físicamente; al hacerlo se eliminan en cascada sus líneas.

### Línea de asiento

- `asiento_id` y `cuenta_id` deben referenciar registros existentes; `cuenta_id` debe ser una cuenta hoja y activa.
- Exactamente uno de `debit` o `credit` debe ser mayor que cero; el otro debe ser cero o ausente.
- `debit` y `credit` son enteros no negativos en centavos; no se admiten flotantes.
- `asiento_id` usa `CASCADE` únicamente cuando se borra físicamente un asiento en borrador; `cuenta_id` usa `RESTRICT` para no perder movimientos históricos.

### Pago

- `numero`, `date`, `fechaVencimiento`, `entity_id`, `amount` y `status` son obligatorios; `amount` debe ser un entero mayor que cero en centavos.
- `fechaVencimiento` debe ser una fecha válida YYYY-MM-DD igual o posterior a `date`; si es anterior, el sistema rechaza el registro con el mensaje "La fecha de vencimiento no puede ser anterior a la fecha del pago o cobro."
- `tipo` distingue cobros de pagos y debe pertenecer al conjunto `cobro`, `pago`; si no se envía, se asume `pago`.
- Si no se envían `series` y `folio`, se generan automáticamente con la serie `COB` o `PAG` según `tipo` y el siguiente folio disponible.
- `entity_id` y `asiento_id`, cuando existen, deben referenciar registros existentes; no existe `document_id` en el pago: solo se admite el vínculo opcional a un asiento.
- `numero` es único; `folio` es un entero positivo único en combinación `(series, folio)`, con `series` vacía normalizada a cadena vacía.
- `asiento_id` es único: un pago genera o referencia como mucho un asiento y un asiento corresponde como mucho a un pago (1:1 opcional).
- `status` es el único campo de estado y solo admite `pendiente`, `pagado` o `anulado`. El estado visible `vencido` se deriva en lectura cuando `status = pendiente` y su `fechaVencimiento` ya pasó respecto a la fecha actual del sistema; nunca se almacena como valor independiente para evitar desincronización.
- Marcar un pago como pagado cambia `status` a `pagado` y conserva el registro en el resumen y en el listado. Marcarlo como anulado cambia `status` a `anulado` y lo excluye de totales vigentes, resumen y alertas.
- Un pago no se elimina físicamente en operaciones normales; cargar o restablecer datos de demostración reemplaza la colección completa de forma atómica, incluidos los movimientos de periodos cerrados.

### Periodo contable

- `startDate` y `endDate` deben ser fechas válidas con `endDate >= startDate`.
- No se permite que dos periodos se solapen, independientemente de su estado (abierto o cerrado).
- Los periodos deben cerrarse en orden cronológico: si un periodo está cerrado, todos los periodos anteriores también deben estar cerrados.
- Un periodo con asientos no se elimina: se cierra (`status = cerrado`). El borrado está restringido por `AsientoContable.period_id`.
- Solo el Administrador financiero puede ejecutar `cerrarPeriodo(id)`, previa confirmación; un periodo ya cerrado no puede cerrarse dos veces y la cancelación no modifica el registro.
- El cierre solo cambia `status` y `updatedAt`; no altera asientos, pagos, saldos ni reportes históricos.
- Toda escritura de asiento o pago valida que la fecha original y la nueva fecha pertenezcan a un periodo abierto, incluidos cambios de estado, anulación y borrado permitido.
- Un periodo cerrado puede consultarse en listados y reportes, pero no ofrece acciones de creación, edición, eliminación ni cambio de estado.

### Registro de actividad

- `fechaHora`, `accion`, `tipoMovimiento`, `movimientoId`, `numero`, `usuarioRut`, `usuarioNombre`, `rolId`, `rolNombre` y `camposModificados` son obligatorios.
- `accion` solo admite `crear`, `editar` o `anular`; `tipoMovimiento` solo admite `asiento` o `pago`.
- Un evento `editar` debe identificar al menos un campo modificado con valores anterior y nuevo distintos.
- No se genera evento cuando la operación falla, no produce cambios o intenta anular dos veces el mismo movimiento.
- Los eventos son inmutables: no existe operación de alta manual, edición ni eliminación desde la interfaz.
- La consulta consolidada y el historial por movimiento solo están disponibles para el Auditor.
- La semilla y el restablecimiento producen el mismo conjunto de eventos, sin referencias a movimientos inexistentes.

### Reportes financieros por periodo

- Los reportes se calculan solo desde asientos con `status = aprobado`; se excluyen borradores y cancelados.
- El saldo inicial de cada cuenta se deriva de movimientos aprobados anteriores al rango del periodo; si no existen, es cero.
- El Balance de Comprobación excluye cuentas con saldo cero al cierre y advierte si los totales deudores y acreedores no coinciden.
- El Estado de Resultados calcula `resultado = ingresos - gastos` y el Balance General incluye el resultado acumulado dentro del patrimonio.
- Una cuenta sin `type` válido impide completar el Estado de Resultados o el Balance General y genera una advertencia identificando la cuenta.
- Un periodo sin movimientos ni saldos muestra estado vacío en los cuatro reportes; un periodo cerrado se consulta sin modificar su estado.

### Alertas de vencimientos

- Solo se consideran pagos con `status = pendiente`; se excluyen `pagado` y `anulado`.
- `fechaReferencia` es siempre la fecha actual del sistema, inyectada como `fechaReferencia = fechaHoyISO()`. `vencido`: `fechaVencimiento < fechaReferencia`. `venceEstaSemana`: `fechaReferencia <= fechaVencimiento <= domingo` de la semana `lunes a domingo`.
- Las categorías son mutuamente excluyentes: un pago vencido dentro de la semana actual solo cuenta en `vencidos`.
- Cada alerta expone cantidad, total en centavos y hasta tres detalles con entidad, monto y fecha de vencimiento; si hay más, se indica el número adicional.
- Las alertas solo se muestran en el panel del Tesorero, se recalculan al actualizar el panel y no crean navegación adicional.

### Filtros y ordenación

- Los filtros de asientos aplican a número o glosa, `status`, `period_id` y rango inclusivo de `date`; el usuario captura el rango en `dd/mm/aaaa` y la comparación usa las fechas ISO subyacentes.
- Los filtros de pagos y cobros aplican a `numero`, tercero vinculado, `notes`, tipo, estado visible y rango inclusivo de `date`; no existe un selector de entidad separado.
- Los filtros de cuentas aplican a `code`, `name`, `type` y `status`, sin filtros de fecha.
- Los filtros de periodos aplican a `name` y `status`, sin filtros de fecha.
- El listado de reportes financieros usa pestañas como único selector de reporte y un único selector de periodo contable; no muestra el selector duplicado «Reporte financiero» ni el bloque «Periodo / Todos los periodos / Aplicar filtros / Limpiar». El resto de tarjetas, tablas y gráficas del resumen financiero se calcula solo para ese periodo.
- La comparación textual elimina tildes y uniforma mayúsculas; los rangos de fecha y monto son inclusivos y una entrada inválida muestra mensaje claro sin alterar el listado.
- Los filtros se combinan con AND, se pueden limpiar y no persisten entre sesiones ni modifican registros.
- El contador derivado de cada listado filtrado usa `registros.length`; en asientos y pagos también usa `totalCentavos` y se presenta como `N registro(s) · $total`, mientras que en cuentas y periodos muestra solo `N registro(s)`.
- Los totales de reportes y exportaciones se muestran con etiquetas legibles («Saldo inicial», «Débitos», «Créditos», «Saldo final» y equivalentes); las claves internas `saldoInicial`, `debitos`, `creditos` y `saldoFinal` nunca se presentan a la persona usuaria.
- Ordenar tablas no muta entidades: se comparan fechas ISO como cronología, importes como enteros y estados según su orden definido.

## Precisión Monetaria y Validación de Totales

- `debit`, `credit`, `amount`, `totalDebit` y `totalCredit` se representan como **enteros en centavos** (`integer`), nunca como flotantes.
- La captura admite hasta 2 decimales y se convierte a centavos con aritmética decimal; se rechaza cualquier importe con más de 2 decimales. No se redondea silenciosamente.
- La validación de balance es por **igualdad exacta de enteros**:
  - `SUM(LineaAsiento.debit) = totalDebit`
  - `SUM(LineaAsiento.credit) = totalCredit`
  - `totalDebit = totalCredit`
- La tolerancia es `0`; no se aceptan diferencias por redondeo.
- Los totales se recalculan desde las líneas en cada alta o edición y se sobrescriben; no se confía en los valores enviados por el cliente.
- Los totales del `ResumenPagos` también se calculan sumando `Pago.amount` en centavos; la conversión a CLP ocurre solo al formatear.
- El MVP opera en una sola moneda (`CLP`) y no realiza conversión de moneda.

## Formatos de Presentación y Entrada

- `FechaFormateada` muestra cualquier fecha sin hora como `dd/mm/aaaa` en listados, formularios, reportes, exportaciones y mensajes; la persistencia y las comparaciones siguen usando ISO.
- `FechaHoraFormateada` muestra cualquier marca con hora como `dd/mm/aaaa hh:mm`, incluidos `RegistroActividad.fechaHora` y los campos `createdAt`/`updatedAt` cuando sean visibles.
- Los rangos de fechas capturados por el usuario aceptan `dd/mm/aaaa`, se convierten a ISO antes de comparar y conservan límites inclusivos.
- `RutFormateado` inserta puntos y guion al escribir y al pegar; el valor canónico visible usa `11.111.111-1`, mientras `rutNormalizado` conserva `11111111k` para validar y autenticar.
- Al pegar `11.111.111-k`, `11111111K` o `11111111k`, el campo conserva una sola representación canónica y no duplica separadores.

## Datos de Ejemplo y Estado Inicial

`DatosEjemplo` y `EstadoInicial` son contratos de configuración para las acciones del panel del Administrador financiero; no se persisten como entidades propias.

### DatosEjemplo (semilla determinista)

`TDE-002` es la **tabla única de datos de ejemplo** de la característica. Toda mención a entidades, periodos, cuentas, asientos, pagos o importes de la semilla en `spec.md`, `contracts/` y `tasks.md` DEBE remitir a esta tabla; no se reproducen aquí otras tablas con montos exactos.

- La semilla usa identificadores derivados de índices fijos y fechas literales; no incluye marcas de tiempo aleatorias.
- Los importes se muestran en CLP sin decimales; internamente se almacenan como enteros en centavos (`$300.000` equivale a `30000000` centavos).
- La fecha de referencia de vencimientos y alertas es siempre la fecha actual del sistema, inyectada como `fechaReferencia = fechaHoyISO()` o `fechaActual = fechaHoyISO()`; no existe `FECHA_REFERENCIA_SEMILLA`.
- Cargar la semilla dos veces reemplaza entidades, periodos, cuentas, asientos, pagos y auditoría por copias idénticas, incluidos los periodos cerrados.
- La regla de no modificar periodos cerrados aplica solo a operaciones normales del usuario; cargar o restablecer datos de demostración reemplaza el conjunto completo.
- Si un periodo de la semilla está cerrado, todos los periodos anteriores también están cerrados.
- Después de cargar, paneles, listados, reportes y gráficas leen el mismo estado sin recálculos divergentes.

Los totales derivados de `TDE-002` son obligatorios y no se persisten: el asiento `DI-1001` aporta `$300.000` en débitos y `$300.000` en créditos; el total global es `$602.500` en débitos y `$602.500` en créditos. Por periodo, débitos y créditos coinciden en `$335.000` para `2026-07`, `$71.500` para `2026-08`, `$60.000` para `2026-09`, `$96.000` para `2026-10` y `$40.000` para `2026-11`. La cuenta `1020 Bancos` cierra sin saldo negativo en `$265.000`, `$253.000`, `$218.000`, `$248.000` y `$208.000`, respectivamente. La serie `SerieResultadoPorPeriodo` es `-$35.000`, `$38.000`, `-$10.000`, `$12.000` y `-$40.000` para esos mismos periodos.

#### TDE-002 — Tabla única de datos de ejemplo

| Tipo | Identificador | Fecha o periodo | Concepto o detalle | Estado | Importe CLP exacto (sin decimales) |
|---|---|---|---|---|---|
| Periodo | `per-2026-07` | 2026-07-01 a 2026-07-31 | 2026-07 | cerrado | — |
| Periodo | `per-2026-08` | 2026-08-01 a 2026-08-31 | 2026-08 | cerrado | — |
| Periodo | `per-2026-09` | 2026-09-01 a 2026-09-30 | 2026-09 | cerrado | — |
| Periodo | `per-2026-10` | 2026-10-01 a 2026-10-31 | 2026-10 | abierto | — |
| Periodo | `per-2026-11` | 2026-11-01 a 2026-11-30 | 2026-11 | abierto | — |
| Entidad | `ent-1` | — | Constructora Andes SpA · cliente · `entidad-1` | activa | — |
| Entidad | `ent-2` | — | Servicios del Pacífico Ltda. · proveedor · `entidad-2` | activa | — |
| Entidad | `ent-3` | — | Arriendos Metropolitanos SpA · proveedor · `entidad-3` | activa | — |
| Entidad | `ent-4` | — | Servicios del Sur SpA · proveedor · `entidad-4` | activa | — |
| Entidad | `ent-5` | — | Comercial Andino Ltda. · cliente · `entidad-5` | activa | — |
| Entidad | `ent-6` | — | Ingeniería Costera S.A. · cliente · `entidad-6` | activa | — |
| Cuenta | `1010` | — | Caja | activo | — |
| Cuenta | `1020` | — | Bancos | activo | — |
| Cuenta | `1100` | — | Clientes | activo | — |
| Cuenta | `1200` | — | IVA Crédito Fiscal | activo | — |
| Cuenta | `2010` | — | Proveedores | pasivo | — |
| Cuenta | `2100` | — | IVA Débito Fiscal | pasivo | — |
| Cuenta | `3010` | — | Capital social | patrimonio | — |
| Cuenta | `4010` | — | Ventas | ingreso | — |
| Cuenta | `4020` | — | Servicios | ingreso | — |
| Cuenta | `5010` | — | Gastos de operación | gasto | — |
| Cuenta | `5020` | — | Arriendo | gasto | — |
| Cuenta | `5030` | — | Sueldos | gasto | — |
| Asiento | `DI-1001` | 2026-07-01 · `per-2026-07` | Aportación de capital inicial: Débito `1020 Bancos` / Crédito `3010 Capital social` | aprobado | $300.000 / $300.000 |
| Asiento | `DI-1002` | 2026-07-10 · `per-2026-07` | Arriendo de julio: Débito `5020 Arriendo` / Crédito `1020 Bancos` | aprobado | $35.000 / $35.000 |
| Asiento | `DI-1003` | 2026-08-06 · `per-2026-08` | Venta de agosto: Débito `1100 Clientes` / Crédito `4010 Ventas` + Crédito `2100 IVA Débito Fiscal` | aprobado | $59.500 / $50.000 + $9.500 |
| Asiento | `DI-1004` | 2026-08-12 · `per-2026-08` | Gastos de operación de agosto: Débito `5010 Gastos de operación` / Crédito `1020 Bancos` | aprobado | $12.000 / $12.000 |
| Asiento | `DI-1005` | 2026-09-08 · `per-2026-09` | Servicios de septiembre: Débito `1100 Clientes` / Crédito `4020 Servicios` | aprobado | $25.000 / $25.000 |
| Asiento | `DI-1006` | 2026-09-15 · `per-2026-09` | Arriendo de septiembre: Débito `5020 Arriendo` / Crédito `1020 Bancos` | aprobado | $35.000 / $35.000 |
| Asiento | `DI-1007` | 2026-10-12 · `per-2026-10` | Cobro de clientes: Débito `1020 Bancos` / Crédito `1100 Clientes` | aprobado | $48.000 / $48.000 |
| Asiento | `DI-1008` | 2026-10-18 · `per-2026-10` | Servicios de octubre: Débito `5010 Gastos de operación` / Crédito `1020 Bancos` | aprobado | $18.000 / $18.000 |
| Asiento | `DI-1009` | 2026-10-22 · `per-2026-10` | Venta de servicios de octubre: Débito `1100 Clientes` / Crédito `4020 Servicios` | aprobado | $30.000 / $30.000 |
| Asiento | `DI-1010` | 2026-11-05 · `per-2026-11` | Arriendo de noviembre: Débito `5020 Arriendo` / Crédito `1020 Bancos` | aprobado | $40.000 / $40.000 |
| Pago | `COB-1001` | 2026-07-15 · vence 2026-07-30 | Cobro de servicios de julio | pagado | $25.000 |
| Pago | `PAG-1001` | 2026-08-20 · vence 2026-08-25 | Pago a proveedor por insumos de agosto | pendiente | $12.000 |
| Pago | `PAG-1002` | 2026-09-18 · vence 2026-09-25 | Pago de mantención anulado por error en factura | anulado | $45.000 |
| Pago | `COB-1002` | 2026-10-25 · vence 2026-11-14 | Cobro de factura de servicios de octubre | pendiente | $58.000 |
| Pago | `PAG-1003` | 2026-11-20 · vence 2026-11-25 | Pago de arriendo de bodega de noviembre | pendiente | $33.000 |
| Pago | `COB-1003` | 2026-11-25 · vence 2026-12-04 | Cobro de venta de servicios de noviembre | pendiente | $42.000 |

Verificación de TDE-002:

- Cinco periodos consecutivos sin solapamiento: `2026-07`, `2026-08` y `2026-09` cerrados; `2026-10` y `2026-11` abiertos.
- Doce cuentas contables, con "IVA Débito Fiscal" e "IVA Crédito Fiscal" con sus nombres exactos.
- Diez asientos, todos `aprobado`, balanceados y con al menos un asiento en cada uno de los cinco periodos.
- Seis pagos o cobros: `COB-1001` pagado, `PAG-1002` anulado y cuatro pendientes; entre los pendientes existe al menos un registro visible como `vencido` y `COB-1003` con vencimiento `2026-12-04`.
- Cada pago o cobro referencia un tercero de ejemplo: `COB-1001` → Constructora Andes SpA (`ent-1`), `PAG-1001` → Servicios del Sur SpA (`ent-4`), `PAG-1002` → Servicios del Pacífico Ltda. (`ent-2`), `COB-1002` → Comercial Andino Ltda. (`ent-5`), `PAG-1003` → Arriendos Metropolitanos SpA (`ent-3`) y `COB-1003` → Ingeniería Costera S.A. (`ent-6`). La columna Tercero y las alertas de vencimiento muestran esos nombres y nunca «—» ni «Sin entidad» para los datos de ejemplo.
- Los seis conceptos de pago o cobro son exactamente los de `TDE-002`; reemplazarlos no altera montos, fechas ni estados.
- Los importes están en miles o decenas de miles de pesos chilenos y se presentan sin decimales.
- No existe un booleano `anulado` ni el campo `anuladoEn`; `vencido` se deriva cuando `status = pendiente` y `fechaVencimiento < fechaActual`.

### EstadoInicial (restablecimiento)

- Colecciones financieras vacías: `cuentas`, `asientos`, `lineas`, `pagos`, `periodos`, `entidades` y `documentos` creados por el usuario.
- `auditoria` vuelve a su estado inicial determinista: sin eventos huérfanos y con eventos de ejemplo cuando la semilla los defina.
- Se conservan `usuarios` y `roles` exactamente como en la semilla de acceso.
- La sesión autenticada del Administrador financiero permanece válida; el restablecimiento no cierra sesión.
- No quedan referencias rotas ni totales incoherentes; los paneles muestran estados vacíos en español.

## Relaciones y Cardinalidades

La cardinalidad se lee como **A ↔ B**: cuántos A puede tener cada B y cuántos B puede tener cada A. Todas las FK del diagrama aparecen aquí y todas las relaciones de aquí aparecen en el diagrama.

| Relación | Cardinalidad | FK | Notas |
|---|---|---|---|
| Rol ← Usuario | 1 a 1..* | `Usuario.rol_id` | FK obligatoria; `RESTRICT` al eliminar el rol |
| Usuario ← Sesion | 1 a 0..1 | `Sesion.usuarioRut` | Como máximo una sesión activa por usuario en la demo; `RESTRICT` |
| Rol ← Sesion | 1 a 0..1 | `Sesion.rolId` | Copia del rol vigente; `RESTRICT` |
| Usuario ← RegistroActividad | 1 a 0..* | `RegistroActividad.usuarioRut` | FK obligatoria; `RESTRICT`; conserva nombre e identidad histórica |
| Rol ← RegistroActividad | 1 a 0..* | `RegistroActividad.rolId` | FK obligatoria; `RESTRICT`; conserva rol histórico |
| AsientoContable ↔ RegistroActividad | 0..1 a 0..* | `tipoMovimiento='asiento'` + `movimientoId` | Referencia lógica polimórfica; integridad resuelta en la capa central |
| Pago ↔ RegistroActividad | 0..1 a 0..* | `tipoMovimiento='pago'` + `movimientoId` | Referencia lógica polimórfica; integridad resuelta en la capa central |
| Entity ← Document | 1 a 0..* | `Document.entity_id` | Relación base; FK obligatoria. Al eliminar Entity, CASCADE sobre Document por regla del módulo 001 |
| Entity ← CuentaContable | 0..1 a 0..* | `CuentaContable.entity_id` | FK opcional; SET NULL al eliminar la entidad |
| Entity ← AsientoContable | 0..1 a 0..* | `AsientoContable.entity_id` | FK opcional; SET NULL al eliminar la entidad |
| Entity ← LineaAsiento | 0..1 a 0..* | `LineaAsiento.entity_id` | FK opcional; SET NULL al eliminar la entidad |
| Entity ← Pago | 1 a 0..* | `Pago.entity_id` | FK obligatoria; `RESTRICT` al eliminar la entidad |
| Document ← AsientoContable | 0..1 a 0..* | `AsientoContable.sourceDocumentId` | FK opcional; `RESTRICT` al eliminar el documento |
| Document ← Pago | — | — | Relación excluida del MVP por FR-015 |
| PeriodoContable ← AsientoContable | 1 a 0..* | `AsientoContable.period_id` | FK obligatoria; `RESTRICT` al eliminar el periodo |
| CuentaContable ← CuentaContable | 0..1 a 0..* | `CuentaContable.parent_id` | Autorreferencia padre/hijo; `RESTRICT` |
| CuentaContable ← LineaAsiento | 1 a 0..* | `LineaAsiento.cuenta_id` | FK obligatoria; `RESTRICT` |
| AsientoContable ← LineaAsiento | 1 a 2..* | `LineaAsiento.asiento_id` | FK obligatoria; CASCADE. Mermaid solo expresa 1..*; el mínimo 2 se valida en la aplicación |
| AsientoContable ← Pago | 0..1 a 0..1 | `Pago.asiento_id` | FK opcional y única; 1:1 opcional |

## Reglas de Eliminación e Integridad Referencial

Se mantiene la **anulación lógica** (`status = cancelado`) para asientos históricos. Los pagos no se eliminan físicamente después de confirmarse: cambian a `pagado` o se derivan como `vencido`. El borrado físico se reserva para asientos en `borrador`.

| FK | Al eliminar el padre | Justificación |
|---|---|---|
| `Usuario.rol_id → Rol.id` | `RESTRICT` | No se elimina un rol con usuarios asignados; los roles de la semilla son fijos |
| `Sesion.usuarioRut → Usuario.rut` | `RESTRICT` | Los usuarios de prueba se conservan; cerrar sesión elimina la sesión, no al usuario |
| `Sesion.rolId → Rol.id` | `RESTRICT` | La sesión necesita su copia de permisos; el rol no se elimina durante la demo |
| `RegistroActividad.usuarioRut → Usuario.rut` | `RESTRICT` | La auditoría debe conservar al responsable; los usuarios de prueba no se eliminan |
| `RegistroActividad.rolId → Rol.id` | `RESTRICT` | La auditoría debe conservar el rol vigente; los roles de la semilla no se eliminan |
| `RegistroActividad` ↔ asiento/pago | `RESTRICT` lógico | No se elimina físicamente un movimiento con eventos; se aplica anulación lógica para conservar la trazabilidad |
| `Document.entity_id → Entity.entity_id` | `CASCADE` (regla base) | Se conserva la regla del módulo 001; no se modifica. Los asientos y pagos se desvinculan con `SET NULL`/`RESTRICT` y no se borran por esta cascada |
| `CuentaContable.parent_id → CuentaContable.id` | `RESTRICT` | Evita cuentas hijas huérfanas y mantiene la jerarquía del plan |
| `CuentaContable.entity_id → Entity.entity_id` | `SET NULL` | La cuenta y su saldo histórico sobreviven; solo se pierde el auxiliar del tercero |
| `AsientoContable.period_id → PeriodoContable.id` | `RESTRICT` | No se borra un periodo con asientos; se cierra |
| `AsientoContable.sourceDocumentId → Document.id` | `RESTRICT` | Conserva la trazabilidad del asiento a su documento de origen; no se borra un documento con asientos asociados |
| `AsientoContable.entity_id → Entity.entity_id` | `SET NULL` | El asiento histórico sobrevive; el tercero es un auxiliar opcional |
| `LineaAsiento.asiento_id → AsientoContable.id` | `CASCADE` | Única cascada contable necesaria: una línea no existe sin su asiento. Solo aplica al borrado físico de asientos en `borrador` |
| `LineaAsiento.cuenta_id → CuentaContable.id` | `RESTRICT` | No se borra una cuenta con movimientos; se marca `inactiva` |
| `LineaAsiento.entity_id → Entity.entity_id` | `SET NULL` | La línea histórica sobrevive; el tercero es un auxiliar opcional |
| `Pago.entity_id → Entity.entity_id` | `RESTRICT` | Un pago siempre requiere un tercero; no se borra una entidad con pagos |
| ~~`Pago.document_id → Document.id`~~ | — | No aplica en el MVP; FR-015 excluye la asociación documento-pago |
| `Pago.asiento_id → AsientoContable.id` | `SET NULL` | El pago sobrevive si se borra físicamente un asiento en borrador; los asientos aprobados/cancelados no se borran |

- **Cascadas**: la única cascada contable nueva es `LineaAsiento.asiento_id`; `Document.entity_id` es una cascada heredada del módulo base. `Entity` y `Document` no borran asientos, líneas, cuentas ni pagos.
- **Conservación del historial**: las referencias opcionales usan `SET NULL`; las obligatorias usan `RESTRICT`. Así se evita perder registros contables al eliminar una `Entity` o un `Document`.
- **Ciclos de vida**: cuentas con movimientos o hijas se inactivan; periodos con asientos se cierran; asientos cancelados y pagos con `status = anulado` se conservan. Los pagos pasan de `pendiente` a `pagado` o `anulado` en el mismo campo de estado y pueden derivarse como `vencido` sin borrarse.
- **Trazabilidad**: `RegistroActividad` es append-only; cualquier movimiento con eventos se anula lógicamente en lugar de borrarse físicamente.
- **Restablecimiento**: es la única operación que vacía colecciones financieras completas y reinicia la auditoría; lo ejecuta solo el Administrador financiero y conserva `Usuario` y `Rol`.

## Reglas de Balance (Partida Doble)

- **Balance por asiento**: `SUM(LineaAsiento.debit) = SUM(LineaAsiento.credit)` y `totalDebit = totalCredit`, con igualdad exacta de enteros en centavos y tolerancia `0`. Los totales se recalculan en cada escritura.
- **Saldo de cuenta**: `balance(cuenta) = SUM(debit de sus líneas) - SUM(credit de sus líneas)`; el saldo se interpreta según `normalBalance` (`debit` o `credit`).
- **Balance general**: en cualquier momento, `SUM(saldos de cuentas con normalBalance = debit) = SUM(saldos de cuentas con normalBalance = credit)`.
- Un asiento no se aprueba si no cumple balance exacto o si su periodo está cerrado.
- La semilla solo genera asientos que cumplen estas reglas antes de persistirse.

## Alcance MVP

No se elimina ninguna de las cinco entidades contables originales; se añaden `Usuario`, `Rol`, `Sesion` para el acceso simulado y `RegistroActividad` para la trazabilidad exigida por la HU16.

| Entidad | Alcance | Motivo |
|---|---|---|
| Usuario | MVP | HU8: credenciales ficticias y panel por rol |
| Rol | MVP | HU8 y HU9: permisos y panel de inicio |
| Sesion | MVP | HU8: autenticación local y cierre de sesión |
| RegistroActividad | MVP | HU16: trazabilidad inmutable de creación, edición y anulación |
| CuentaContable | MVP | Plan de cuentas necesario para clasificar los movimientos |
| AsientoContable | MVP | Cabecera del registro contable |
| LineaAsiento | MVP | Implementa la partida doble |
| PeriodoContable | MVP | `period_id` es obligatorio y controla periodos abiertos/cerrados |
| Pago | MVP | Tesorería/cobros/desembolsos y resumen por estado (HU4 y HU12) |

> Decisión confirmada: `Pago` forma parte del MVP (clarificación 2026-11-02).

## Decisiones Resueltas

- `AsientoContable.sourceDocumentId`: se adopta `RESTRICT` para conservar la trazabilidad (clarificación 2026-11-02).
- `Pago` forma parte del MVP (clarificación 2026-11-02).
- Moneda única `CLP` sin conversión (clarificación 2026-11-02).
- Sin solapamiento de periodos, abiertos o cerrados (clarificación 2026-11-02).
- La autenticación se simula con `Usuario`, `Rol` y `Sesion` en `sessionStorage`; no existe servicio externo (HU8).
- El RUT se normaliza para comparar; el mensaje de error es idéntico para RUT desconocido y contraseña incorrecta (HU8).
- `Usuario.activo === false` produce "Usuario inactivo. Contacta al administrador." y un rol inexistente produce "El usuario no tiene un rol válido asignado.", sin crear sesión (HU8).
- En escritorio las siete secciones del menú están siempre visibles; los permisos restringen el contenido y las acciones, no la visibilidad de esas etiquetas (HU9, HU11 y HU24).
- Las secciones excluidas Entidades, Documentos y Búsqueda no tienen control de navegación ni aparecen en el menú.
- La carga de semilla reemplaza el conjunto previo y el restablecimiento conserva usuarios y roles (HU10).
- `fechaVencimiento` es obligatoria y `vencido` es un estado derivado en lectura desde `status = pendiente`; no se almacena como valor independiente (HU12).
- Los cuatro estados financieros se calculan solo desde asientos aprobados; los saldos iniciales se derivan de periodos anteriores y no se persisten como snapshots (HU13).
- El cierre de periodos usa confirmación, permiso de Administrador financiero, validación cronológica y bloqueo en la capa de escritura para todos los roles, sin reapertura en este alcance (HU14).
- `RegistroActividad` es la entidad persistente de auditoría; no se persisten eventos en asientos/pagos ni se crea una sección nueva de menú (HU16).
- La anulación de pagos se modela con `status = anulado` en el único campo de estado y conserva el registro; no se usa `status = cancelado`, el booleano `anulado` ni `anuladoEn` (HU16).
- Las alertas de vencimientos son vistas derivadas del panel del Tesorero, con semanas de lunes a domingo y categorías mutuamente excluyentes (HU17).
- La identidad corporativa usa la constante `Comercial Los Andes SpA` y un logotipo ficticio en línea, sin configuración editable (HU18).
- La exportación comparte el modelo generado para la pantalla, es de solo lectura y no produce eventos de auditoría (HU19).
- El catálogo de exportación incluye "Movimientos por Periodo" con columnas Fecha, Concepto, Cuenta, Débito y Crédito; este alcance ofrece solo PDF y Excel y no incluye CSV ni HTML (HU19).
- Los filtros son estado local de cada listado, no una entidad ni una búsqueda global; cada pantalla expone solo sus filtros declarados y en reportes se usa un selector de periodo (HU20).
- Los filtros por página, el selector de periodo de reportes y el contador `N registro(s) · $total` son vistas derivadas y no se persisten (HU20).
- Paleta, íconos, ordenación, confirmaciones y menú móvil se derivan de configuración compartida y no alteran reglas financieras (HU21).

## Notas de Extensibilidad

- Los campos base de `Entity` y `Document` conservan sus nombres y semántica; este módulo solo añade registros propios y referencias por `entity_id` e `id` de documento.
- `ModuleConfig` puede renombrar términos (`labels`: asiento, cuenta, pago), añadir campos personalizados (`customFields` con `target: "document"` o `"entity"`) y definir el ciclo de vida de `status` para asientos y pagos (`statusLifecycle`).
- La numeración por serie y folio sigue la convención del módulo base; la numeración automática es obligatoria para todo asiento creado desde la interfaz y el estado inicial es `borrador`.
- La reapertura de periodos queda fuera de las extensiones previstas; los comprobantes descargables en formatos adicionales y el ajuste por tipo de cambio son puntos de extensión posteriores, mientras el cierre simple y los cuatro reportes financieros ya están en el MVP.
- `Rol.permisos` puede incorporar nuevas secciones sin cambiar la forma de `Usuario` ni de `Sesion`.
- Si el alcance deja de ser una demostración, `Usuario`/`Sesion` deben sustituirse por un proveedor de identidad real; el resto del modelo contable no depende de ese cambio.

## Vistas Derivadas (Historias de Usuario 7 a 29)

Estas vistas no introducen colecciones persistentes nuevas. Se calculan en memoria desde entidades persistidas o desde la configuración de la sesión.

### Panel y Gráficas (HU7)

| Vista derivada | Origen | Campos calculados | Regla de presentación |
|---|---|---|---|
| `SerieIngresosGastos` | `calcularResumen` filtrado por el periodo seleccionado | `periodo`, `ingresosCentavos`, `gastosCentavos` | Barras agrupadas del periodo seleccionado; tarjetas, tablas y gráficas comparten ese filtro |
| `SerieResultado` | `calcularResumen` agrupado por los cinco periodos de `TDE-002` | `periodo`, `resultadoCentavos` | "Tendencia del resultado": línea continua con exactamente un punto por periodo de `2026-07` a `2026-11`, sin depender del periodo seleccionado |
| `DistribucionGastos` | `calcularSaldosCuentas` filtrado por el periodo seleccionado | `cuentaId`, `codigo`, `nombre`, `gastoCentavos`, `porcentaje` | Dona; segmentos ordenados de mayor a menor gasto |
| `EstadoVacioGraficas` | Ausencia de periodos, movimientos aprobados o gastos | `mensaje` | Texto en español en lugar de SVG vacío |

- Toda serie se deriva de importes en centavos y se convierte a CLP solo en la capa de formato compartida.
- `SerieResultado` debe cuadrar con `ingresosCentavos - gastosCentavos` del mismo periodo y, con `TDE-002`, mostrar `-$35.000`, `$38.000`, `-$10.000`, `$12.000` y `-$40.000` para `2026-07` a `2026-11`.
- `DistribucionGastos` excluye cuentas con saldo cero y solo considera asientos en estado `aprobado`.
- Cambiar el periodo recalcula las vistas derivadas sin mutar las entidades base.

### Paneles por Rol y Navegación (HU8, HU9, HU10, HU11)

| Vista derivada | Origen | Regla de presentación |
|---|---|---|
| `PanelInicio` | `Sesion.panelInicio` y `Sesion.permisos` | Administrador: resumen integral, periodos y asuntos prioritarios. Contador: cuentas, asientos y reportes. Tesorero: pagos, cobros y flujo de efectivo. Auditor: trazabilidad, reportes e historial |
| `OpcionMenu` | Catálogo fijo de siete secciones | En escritorio las siete opciones están siempre visibles, con ícono y nombre en texto blanco sobre fondo oscuro; la sección activa se resalta. Los permisos controlan el contenido y las acciones, no esta visibilidad |
| `DestinoNavegacion` | Mapa fijo pantalla → control | Cada pantalla tiene un único control visible: el del menú, salvo el panel inicial que se abre con el login |
| `ControlAccion` | `Sesion.permisos.datosDemo` y `cerrarSesion` | Cargar datos, restablecer datos y cerrar sesión son acciones del panel, no entradas de menú |
| `MensajeBloqueo` | Intento de abrir sección no permitida o eliminada | Muestra "Acceso no disponible" o "Sección no disponible" sin presentar contenido |
| `BotonMenu` | Ancho de pantalla | Solo se muestra en pantallas pequeñas; en escritorio el menú lateral permanente sustituye al botón |

**Mapa de navegación única**:

| Pantalla | Único control que la abre | Visible en menú de escritorio | Roles con acceso al contenido |
|---|---|---|---|
| Panel | "Panel" en el menú; el inicio de sesión abre el mismo panel | Sí | Administrador financiero, Contador, Tesorero, Auditor |
| Resumen financiero | "Resumen financiero" en el menú | Sí | Administrador financiero, Contador |
| Cuentas contables | "Cuentas contables" en el menú | Sí | Administrador financiero, Contador |
| Asientos contables | "Asientos contables" en el menú | Sí | Administrador financiero, Contador |
| Pagos y cobros | "Pagos y cobros" en el menú | Sí | Administrador financiero, Tesorero |
| Periodos contables | "Periodos contables" en el menú | Sí | Administrador financiero |
| Reportes financieros | "Reportes financieros" en el menú | Sí | Administrador financiero, Contador, Auditor |
| Entidades | Sin control de navegación | No | Ninguno |
| Documentos | Sin control de navegación | No | Ninguno |
| Búsqueda | Sin control de navegación | No | Ninguno |

- Las siete primeras filas son la lista completa y ordenada del menú lateral en escritorio para cualquier sesión válida.
- Una opción visible cuyo rol no tenga acceso muestra "Acceso no disponible" y no revela información de esa sección.

### Resumen de Pagos (HU12)

| Vista derivada | Origen | Campos calculados | Regla de presentación |
|---|---|---|---|
| `EstadoPago` | `Pago.status` y `Pago.fechaVencimiento` con `fechaActual = fechaHoyISO()` inyectable | `anulado` si `status = anulado`; `pagado` si `status = pagado`; `vencido` si `status = pendiente` y `fechaVencimiento < fechaActual`; `pendiente` en caso contrario | Clasificación derivada en lectura desde un único campo persistido; el resumen y el filtro usan siempre esta misma función |
| `ResumenPagos` | Agrupación de `Pago` por `EstadoPago` | `estado`, `cantidad`, `totalCentavos` | Muestra simultáneamente pendiente, pagado y vencido, con ceros y mensaje de estado vacío cuando no hay pagos; excluye `anulado` de totales vigentes |
| `FiltroEstadoPago` | Selección del usuario | `todos`, `pendiente`, `pagado`, `vencido`, `anulado` | Actualiza el listado de inmediato; resalta el estado elegido sin ocultar los otros totales |
| `ListadoPagosFiltrado` | `Pago[]` filtrado por `FiltroEstadoPago` | Registros visibles | Mensaje específico cuando el filtro no produzca resultados |

- El resumen y el filtro viven dentro de "Pagos y cobros"; no crean menú ni botón de navegación adicional.
- Solo Administrador financiero y Tesorero ven el resumen y el filtro, porque son los roles con acceso a pagos.
- Las cantidades y totales del resumen deben coincidir exactamente con el listado filtrado y con TDE-002 cuando la semilla esté cargada.
- Los importes se suman en centavos y se formatean en CLP con la utilidad compartida.

### Selector de Periodo del Resumen Financiero (HU1)

| Vista derivada | Origen | Regla de presentación |
|---|---|---|
| `SelectorPeriodoResumen` | `PeriodoContable` con `status = abierto`, ordenados por `startDate` | La selección inicial DEBE ser el periodo abierto más reciente; con TDE-002 es `per-2026-11` |
| `IndicadoresPeriodoSeleccionado` | `SelectorPeriodoResumen` y movimientos aprobados | Los indicadores y la tabla "Gastos por cuenta" se calculan para el periodo inicial y se recalculan al cambiar de selección |

- Si no existen periodos abiertos, el selector queda vacío y se muestra el mensaje de estado vacío definido, sin seleccionar un periodo cerrado automáticamente.
- El valor inicial es estado de vista: no se persiste ni altera los datos financieros.

### Acciones de Tabla por Estado (HU3, HU4, HU5, HU14 y HU21)

| Vista derivada | Origen | Regla de presentación |
|---|---|---|
| `AccionesAsiento` | `AsientoContable.status` | `borrador`: Editar, Aprobar, Eliminar, Historial; `aprobado`: Ver detalle, Anular, Historial; `cancelado`: Ver detalle, Historial |
| `AccionesPago` | `EstadoPago` | `pendiente` o `vencido`: Editar, Marcar pagado, Anular, Historial; `pagado` o `anulado`: Ver detalle, Historial |
| `AccionesPeriodo` | `PeriodoContable.status` | `cerrado`: solo el estado, sin "Editar" ni "Cerrar"; `abierto`: Editar y Cerrar según permiso |
| `BotonAccionTabla` | `contracts/acciones-tabla-estado.md` | Toda acción de tabla usa los mismos tokens visuales de la aplicación, nunca un botón sin estilo del navegador |

- La matriz anterior es exhaustiva: no se muestran acciones adicionales para el estado vigente.
- El formulario de alta no incluye selector de estado: el asiento se crea en `borrador` con número y folio automáticos; `aprobado` y `cancelado` solo se alcanzan con las acciones posteriores de la matriz.
- Los permisos pueden quitar acciones, pero nunca añadir una acción prohibida por el estado.
- La matriz exacta y su verificación se definen en `contracts/acciones-tabla-estado.md`.

### Estados Financieros (HU13)

| Vista derivada | Origen | Campos calculados | Regla de presentación |
|---|---|---|---|
| `SaldoContable` | `LineaAsiento` de asientos aprobados hasta una fecha límite | `cuentaId`, `debitCentavos`, `creditCentavos`, `saldoCentavos` | Saldo inicial usa movimientos anteriores al periodo; saldo final incluye el periodo |
| `LibroMayorAgrupado` | `SaldoContable` y movimientos del periodo, agrupados por `cuentaId` | `codigo`, `nombre`, `naturaleza`, `saldoInicial`, `debitos`, `creditos`, `saldoFinal` | Solo cuentas con movimientos o saldo; el saldo final se calcula según `normalBalance`; CLP, orden por código y fila final de totales |
| `BalanceComprobacion` | `SaldoContable` al cierre | `cuenta`, `saldoDeudor`, `saldoAcreedor`, `totalDeudor`, `totalAcreedor` | Excluye saldo cero; advierte si los totales no coinciden |
| `EstadoResultados` | `SaldoContable` de cuentas `ingreso` y `gasto` | `ingresos`, `gastos`, `resultado` | `resultado = ingresos - gastos`; advierte si una cuenta no tiene tipo válido |
| `BalanceGeneral` | `SaldoContable` de `activo`, `pasivo` y `patrimonio` | `activos`, `pasivos`, `patrimonio`, `resultadoAcumulado` | Incluye el resultado acumulado en patrimonio; advierte si no cuadra |

- Los reportes son de solo lectura y no permiten capturar cifras manualmente ni modificar movimientos.
- `LibroMayorAgrupado` calcula el saldo final como saldo inicial más débitos menos créditos para cuentas de naturaleza deudora, y saldo inicial más créditos menos débitos para cuentas de naturaleza acreedora; una cuenta con movimientos nunca presenta `$0` en saldo inicial, débitos, créditos o saldo final.
- La fila de totales del Libro Mayor muestra saldo inicial, débitos, créditos y saldo final, con débitos y créditos del periodo siempre iguales.
- Los periodos cerrados se consultan sin cambiar su estado; la selección de otro periodo recalcula las cinco vistas.
- Las advertencias son mensajes en español y bloquean la exportación cuando una igualdad contable no se cumple.

### Cierre de Periodo (HU14)

| Vista derivada | Origen | Regla de presentación |
|---|---|---|
| `CierrePeriodo` | Acción confirmada sobre `PeriodoContable` | Solo Administrador financiero; cambia `status` a `cerrado` y `updatedAt` |
| `MensajePeriodoCerrado` | Intento de escribir en un periodo cerrado | Mensaje claro en español; bloquea guardado original y destino |
| `ListadoPeriodoCerrado` | `PeriodoContable.status = cerrado` | Muestra el estado y oculta acciones de modificación para todos los roles |

- El bloqueo se aplica a crear, editar, eliminar, anular y cambiar fecha de asientos y pagos, incluido el Administrador financiero.
- La validación se ejecuta contra el estado vigente al guardar, por lo que un formulario abierto antes del cierre no puede escribir después.
- Los reportes y listados de periodos cerrados siguen disponibles para los roles autorizados.

### Trazabilidad (HU16)

| Vista derivada | Origen | Regla de presentación |
|---|---|---|
| `HistorialAuditoria` | `RegistroActividad` filtrado por `tipoMovimiento` y `movimientoId` | Eventos en orden cronológico descendente |
| `RegistroConsolidado` | `RegistroActividad` de asientos y pagos | Consulta de solo lectura dentro de "Reportes financieros", solo para Auditor |
| `FiltroAuditoria` | Selección del Auditor | Filtra por tipo de movimiento, acción y usuario; sin búsqueda global |
| `EstadoVacioAuditoria` | Ausencia de eventos o sin coincidencias | Mensaje en español; nunca inventa eventos |

- El detalle de cada movimiento ofrece su historial sin duplicar la consulta consolidada como opción de menú.
- Los roles distintos del Auditor reciben "Acceso no disponible" y no ven eventos.

### Alertas de Vencimientos (HU17)

| Vista derivada | Origen | Campos calculados | Regla de presentación |
|---|---|---|---|
| `SemanaReferencia` | Fecha actual del sistema inyectada como `fechaReferencia = fechaHoyISO()` | `inicioLunes`, `finDomingo` | Define el rango de la alerta semanal |
| `AlertaPago` | `Pago` con `status = pendiente` y `fechaVencimiento` | `categoria`, `cantidad`, `totalCentavos`, `detalles[]` | `vencido` o `venceEstaSemana`, sin duplicar pagos |
| `ResumenAlerta` | `AlertaPago` | `cantidad`, `totalCLP`, `adicionales` | Hasta tres detalles y contador de pagos restantes |
| `PanelTesorero` | `Sesion.rolId = tesorero` y alertas | Bloques informativos | Sin `data-action`, sin enlaces y sin nueva opción de menú |

- Las alertas se recalculan al iniciar sesión, al volver al panel y al actualizar pagos.
- Los importes y fechas usan los formateadores compartidos y coinciden con "Pagos y cobros".

### Identidad Corporativa y Exportación (HU18 y HU19)

| Vista derivada | Origen | Regla de presentación |
|---|---|---|
| `IdentidadCorporativa` | Constante `NOMBRE_EMPRESA = "Comercial Los Andes SpA"` y logotipo ficticio en línea | Presente en el encabezado de todas las pantallas posteriores al acceso |
| `ModeloExportacion` | Reporte activo, periodo y utilidades compartidas | Único origen para pantalla, PDF y Excel: empresa, periodo, fecha de generación, filas, totales y estado vacío |
| `MovimientosPorPeriodo` | `ModeloExportacion` con `reporte = "movimientos"` | Columnas Fecha, Concepto, Cuenta, Débito y Crédito; mismo modelo, permisos y validación que los reportes |
| `ArchivoReporte` | `ModeloExportacion` y generador vanilla | Descarga con `Blob`/`URL.createObjectURL`; nombre `Comercial-Los-Andes-SpA_<reporte>_<periodo>.{pdf,xls}`; sin CSV ni HTML en este alcance |
| `TotalesReporte` | Cálculo del reporte | Deben coincidir exactamente entre pantalla y archivo; exportación bloqueada si el reporte no cuadra |

- La identidad corporativa no sustituye el título de la pantalla ni aparece como opción de menú.
- Si falta el logotipo, se conserva el nombre y una referencia visual clara.
- Exportar no muta filtros, periodos, datos ni auditoría.

### Filtros, Interfaz y Accesibilidad (HU20 y HU21)

| Vista derivada | Origen | Regla de presentación |
|---|---|---|
| `FiltroPorPagina` | Entrada local del usuario | Cuentas: `texto` sobre código o nombre, `tipo` y `estado`, sin fechas. Periodos: `texto` sobre nombre y `estado`, sin fechas. Asientos: `texto` sobre número o glosa, `estado`, `periodo`, `fechaDesde` y `fechaHasta`. Pagos y cobros: `texto` sobre número, tercero o nota, `tipoPago`, `estado`, `fechaDesde` y `fechaHasta`. Reportes: `periodo`. Todos se combinan con AND, los rangos son inclusivos y el texto se compara sin tildes ni mayúsculas |
| `ListadoFiltrado` | Entidades del listado y `FiltroPorPagina` | Solo registros visibles para el rol; `registros.length` y `totalCentavos` alimentan `N registro(s) · $total` en asientos y pagos; cuentas y periodos muestran solo `N registro(s)` sin importe; mensaje específico cuando no hay resultados |
| `OrdenTabla` | Columna seleccionada y sentido | Comparadores por fecha ISO, centavos y estado; no muta entidades |
| `PaletaColores` e `IconoSeccion` | `src/contabilidad/interfaz-config.js` | Mismos tokens e íconos en menú, encabezados, mensajes y tablas |
| `MensajeConfirmacion` | Guardado o eliminación permitida | Confirmación antes de borrar, mensaje de éxito después de guardar/borrar y ningún mensaje de éxito en fallos |
| `MenuAdaptable` | Catálogo fijo de `OpcionMenu` y CSS responsive | Mismas siete secciones en escritorio y celular; en escritorio es permanente y en celular se abre con "Menú" y se cierra al navegar |

- Los filtros y la ordenación son estado de vista; no se persisten y no sustituyen los permisos.
- La interfaz no crea nuevas opciones de menú, no modifica reglas financieras y mantiene el texto visible junto al ícono.

### Mejora de Usabilidad sin Cambios Funcionales (HU22 a HU29)

| Vista derivada | Origen | Regla de presentación |
|---|---|---|
| `PantallaAcceso` | `src/components/acceso.js` y estilos de `index.html` | Formulario y tabla de usuarios visibles en el flujo normal; "Ingresar" inmediatamente después del último campo, sin espacio vacío superior ni desplazamiento horizontal |
| `IdentificacionUsuario` | `Sesion.usuarioNombre`, `Sesion.rolId` y acciones de `src/contabilidad/permisos.js` | Nombre, rol y "Cerrar sesión" agrupados en el encabezado de todas las pantallas con sesión válida |
| `MenuLateral` | `OpcionMenu` y CSS del drawer | Siempre visible en escritorio y alineado al borde izquierdo; ícono y nombre en texto blanco sobre fondo oscuro; sección activa resaltada; en celular se despliega desde "Menú" con las mismas siete etiquetas y orden |
| `ImporteFormateado` | Enteros en centavos y `src/contabilidad/dinero.js` | "$" antes del valor, puntos de separación de miles y sin decimales; "$5.000" para cinco mil en listados, formularios, resúmenes, reportes y mensajes |
| `FormularioVisible` | Formularios de creación en `index.html` | Aparece antes del listado y permanece visible sin acciones adicionales ni ventana modal |
| `ListadoPrincipal` | Colecciones persistidas filtradas por `FiltroPorPagina` | Permanece visible junto al formulario con sus filtros intactos |
| `ControlFiltro` | `FiltroPorPagina` y controles de `index.html` | La "×" limpia solo su filtro y la flecha abre opciones; ambos controles separados y legibles incluso con texto extenso |
| `FilaTotales` | `LibroMayorAgrupado` y `TotalesReporte` | Totales alineados con saldo inicial, débitos, créditos y saldo final; importes e igualdad contable sin cambios |
| `MensajeListaVacia` | `ResultadoVacio` y ausencia de registros | Mensaje informativo en español dentro del área del listado; distinto de un error y ausente cuando existen registros |

- Ninguna de estas vistas introduce colecciones persistentes ni campos nuevos; se calculan o renderizan desde entidades, permisos y configuración ya definidos.
- El formato chileno es solo de presentación: los cálculos siguen operando con enteros en centavos y conservan idénticos resultados.
- Las mejoras se aplican a todos los roles que ya tenían acceso a las pantallas afectadas y no cambian operaciones, reglas de negocio, permisos ni opciones de menú.

## Decisiones de Persistencia Actualizadas

- El mecanismo por defecto es `sessionStorage` para todas las colecciones del módulo, incluidas `Usuario`, `Rol`, `Sesion`, `RegistroActividad` y las estructuras base `Entity`/`Document` que utilice el módulo.
- No se persisten agregaciones, gráficas, alertas, filtros por página, ordenación de tablas, modelos de exportación, permisos derivados, estados de pago calculados, formatos de fecha/RUT ni vistas de usabilidad (acceso en formato anterior, identificación del encabezado, menú alineado, importes formateados, formulario visible, controles de filtro, fila de totales ni mensajes de lista vacía); se recomputan desde el estado de la sesión.
- `RegistroActividad` se persiste como colección append-only con `CLAVES.auditoria` y se reinicia de forma determinista con la semilla.
- La migración desde `localStorage` queda trazada en `tasks.md` como T301; las garantías de integridad referencial se documentan en `contracts/entity-storage.md`.
