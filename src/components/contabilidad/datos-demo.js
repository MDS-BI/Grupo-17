import { formatearCentavos, renderBoton } from '../utiles.js';
import { renderTabla } from '../tabla.js';

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function objeto(valor) {
  return valor && typeof valor === 'object' ? valor : {};
}

function texto(valor) {
  return String(valor ?? '').trim();
}

function centavosDe(valor) {
  if (Number.isInteger(valor)) return valor;
  const numero = Number(String(valor ?? '').replace(/[^\d-]/g, ''));
  return Number.isFinite(numero) ? Math.trunc(numero) : 0;
}

function totalDe(valor, campo) {
  return lista(valor).reduce((total, registro) => total + centavosDe(registro?.[campo] ?? registro?.amount ?? 0), 0);
}

export function renderVistaDatosDemo(estado = {}, filtros = {}) {
  const parametros = objeto(estado);
  const sesion = parametros.sesion || null;
  const datos = objeto(parametros.datos ?? parametros.semilla ?? parametros);
  const cuentas = lista(datos.cuentas);
  const periodos = lista(datos.periodos);
  const asientos = lista(datos.asientos);
  const pagos = lista(datos.pagos);
  const filas = [
    { categoria: 'Cuentas contables', cantidad: cuentas.length, detalle: 'Plan de cuentas de ejemplo' },
    { categoria: 'Periodos contables', cantidad: periodos.length, detalle: 'Rangos abiertos y cerrados' },
    { categoria: 'Asientos aprobados', cantidad: asientos.length, detalle: formatearCentavos(totalDe(asientos, 'totalDebito')) },
    { categoria: 'Pagos y cobros', cantidad: pagos.length, detalle: formatearCentavos(totalDe(pagos, 'amount')) }
  ];

  if (sesion && sesion.rolId !== 'administrador') {
    return `<section id="vista-datos-demo" class="vista vista-datos-demo" data-vista="datosDemo">
  <header class="cabecera-vista"><h1>Datos de ejemplo</h1></header>
  <p class="mensaje-acceso" data-mensaje="acceso" role="alert">Acceso no disponible</p>
</section>`;
  }

  return `<section id="vista-datos-demo" class="vista vista-datos-demo" data-vista="datosDemo">
  <header class="cabecera-vista">
    <h1>Datos de ejemplo</h1>
    <p>Cargue o restablezca el conjunto determinista de cuentas, periodos, asientos y pagos.</p>
  </header>
  <div class="acciones-datos-demo">
    ${renderBoton({ id: 'btn-cargar-datos', texto: 'Cargar datos de ejemplo', accion: 'cargarDatos', variante: 'primario' })}
    ${renderBoton({ id: 'btn-restablecer-datos', texto: 'Restablecer datos', accion: 'restablecerDatos', variante: 'peligro' })}
  </div>
  ${renderTabla({
    idTabla: 'tabla-datos-demo',
    titulo: 'Contenido incluido en la semilla',
    columnas: [
      { clave: 'categoria', etiqueta: 'Categoría', visible: true, ordenable: true, tipo: 'texto' },
      { clave: 'cantidad', etiqueta: 'Cantidad', visible: true, ordenable: true, tipo: 'texto' },
      { clave: 'detalle', etiqueta: 'Detalle', visible: true, ordenable: false, tipo: 'texto' }
    ],
    filas,
    vacio: 'No hay datos de ejemplo disponibles.'
  })}
  <p class="estado-vacio" role="status">La carga se realiza solo en la sesión actual y no modifica la configuración de usuarios ni roles.</p>
</section>`;
}
