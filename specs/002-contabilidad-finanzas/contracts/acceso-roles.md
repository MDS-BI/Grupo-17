# Contrato de Acceso, Roles y Sesión

## Propósito

Definir la interfaz entre la pantalla de acceso, la capa centralizada de almacenamiento y las vistas que consumen permisos. La autenticación es una simulación local sin backend e incluye mensajes específicos para usuario inactivo y rol inválido (HU8 y HU9).

## Forma de los Datos

```js
// Usuario
{
  rut: "11.111.111-1",
  rutNormalizado: "111111111",
  nombre: "Administrador financiero",
  contraseña: "Admin2026!",
  rol_id: "administrador",
  activo: true
}

// Rol
{
  id: "administrador",
  nombre: "Administrador financiero",
  panelInicio: "integral",
  permisos: [PermisoRol],
  accionesPanel: ["cargarDatos", "restablecerDatos", "cerrarSesion"]
}

// PermisoRol (embebido en Rol.permisos)
{
  seccion: "cuentas",
  acceso: "gestionar",
  acciones: ["crear", "editar", "eliminar"],
  visibleEnMenu: true
}

// visibleEnMenu pertenece al catálogo fijo de siete secciones y no oculta opciones del menú por rol.

// Sesion
{
  id: "ses-1",
  usuarioRut: "11.111.111-1",
  rolId: "administrador",
  permisos: [PermisoRol],
  panelInicio: "integral",
  estado: "autenticada",
  iniciadaEn: "2026-11-23T10:00:00.000Z"
}
```

## Operaciones

- `formatearRUT(valor)`: inserta puntos y guion (`111111111` → `11.111.111-1`); acepta `K` o `k` como dígito verificador y devuelve la representación visible canónica sin duplicar separadores.
- `formatearRUTEnEdicion(valor)`: formatea en cada pulsación y al pegar, descarta caracteres distintos de dígitos, puntos, guion y `K`/`k`, limita la entrada a 9 dígitos (máximo 12 caracteres visibles con separadores) y devuelve el valor parcial listo para mostrarse en el campo.
- `normalizarRUT(rut)`: elimina puntos y guion, normaliza `k`/`K` a `K` y devuelve la forma de comparación; un RUT pegado con o sin separadores produce el mismo valor.
- `validarFormatoRUT(rut)`: comprueba 7 u 8 dígitos y dígito verificador numérico, `K` o `k`; no valida autenticidad.
- `iniciarSesion(rut, contraseña)`: compara `normalizarRUT(rut)` y contraseña contra los usuarios de la semilla; crea `Sesion` o devuelve el mensaje correspondiente a credenciales inválidas, usuario inactivo o rol inválido.
- `cerrarSesion()`: elimina la sesión activa y bloquea el acceso a cualquier panel.
- `obtenerSesionActiva()`: devuelve la sesión vigente o `null`.
- `obtenerPermisos(seccion)`: devuelve el `PermisoRol` de la sección para la sesión activa.
- `puedeAcceder(seccion)`: devuelve `true` solo si `visibleEnMenu` es `true` y `acceso !== "noDisponible"`; no determina la visibilidad de la opción en el menú.
- `puedeEjecutar(accion)`: comprueba `accionesPanel` o las acciones del permiso de sección y además la matriz por estado de `contracts/acciones-tabla-estado.md`.
- `obtenerPanelInicio()`: devuelve la clave `panelInicio` de la sesión activa.

## Reglas de Acceso

| Rol | Panel | Secciones permitidas | Acciones globales |
|---|---|---|---|
| Administrador financiero | `integral` | Panel, Resumen financiero, Cuentas, Asientos, Pagos, Periodos, Reportes | Cargar datos, Restablecer datos, Cerrar sesión |
| Contador | `contable` | Panel, Resumen financiero, Cuentas, Asientos, Reportes | Cerrar sesión |
| Tesorero | `tesoreria` | Panel, Pagos | Cerrar sesión |
| Auditor | `auditoria` | Panel, Reportes (solo consulta) | Cerrar sesión |

- Toda sesión válida ve en el menú lateral de escritorio las siete secciones: Panel, Resumen financiero, Cuentas contables, Asientos contables, Pagos y cobros, Periodos contables y Reportes financieros.
- Una sección visible sin acceso muestra "Acceso no disponible" y no revela información.
- Entidades, Documentos y Búsqueda siempre son `noDisponible` y no generan `OpcionMenu`.
- El campo RUT aplica `formatearRUTEnEdicion` en cada evento `input`, incluso al pegar, y usa `maxlength="12"`; `K` y `k` son equivalentes para validar y autenticar.
- El inicio de sesión acepta el RUT escrito con o sin puntos y guion; `normalizarRUT` produce la misma identidad antes de comparar contra los usuarios de prueba.
- Toda fecha u hora visible del acceso, incluida la sesión iniciada, usa `dd/mm/aaaa` o `dd/mm/aaaa hh:mm`; la persistencia conserva ISO.
- El error para RUT inexistente y contraseña incorrecta es exactamente "RUT o contraseña incorrectos".
- Si el usuario existe pero `activo === false`, el error es exactamente "Usuario inactivo. Contacta al administrador." y no se crea sesión.
- Si las credenciales son válidas pero no existe un `Rol` para `rol_id`/`rolId`, el error es exactamente "El usuario no tiene un rol válido asignado." y no se crea sesión.
- Los mensajes de usuario inactivo y rol inválido no sustituyen al mensaje genérico de credenciales inválidas.
- Si falta RUT o contraseña, se devuelve un mensaje específico por campo y no se crea sesión.
- Los permisos se copian a la sesión al autenticarse; un cambio de rol requiere cerrar sesión.
- Después de cerrar sesión, cualquier intento de navegación interna debe redirigir a la pantalla de acceso.

## Puntos de Montaje y Eventos

- Pantalla de acceso: `[data-acceso="formulario"]`, campos `[data-acceso="rut"]` y `[data-acceso="contraseña"]`, acción `[data-acceso="ingresar"]`.
- El campo `[data-acceso="rut"]` tiene `maxlength="12"` y un listener `input` que aplica `formatearRUTEnEdicion` antes de cualquier validación o envío.
- Cierre de sesión: `[data-accion="cerrar-sesion"]`, presente en los cuatro paneles.
- Eventos: `acceso:sesion-iniciada` con `detail = { usuarioRut, rolId, panelInicio }` y `acceso:sesion-cerrada` sin `detail`.
- Los componentes de menú y panel escuchan estos eventos para renderizarse de nuevo.

## Restricciones

- Sin `fetch`, XHR, WebSockets ni servicios de identidad.
- Sin `localStorage`; la sesión se guarda solo en `sessionStorage` mediante la capa centralizada.
- Las contraseñas son ficticias, no se registran en consolas ni se muestran después de la autenticación.
- Ningún componente consulta catálogos de roles directamente; toda lectura pasa por estas operaciones.
