import { formatearCLP } from '../contabilidad/dinero.js';
import { formatearFecha as convertirFecha } from '../contabilidad/fechas.js';
import { claseEstado, PALETA_ESTADOS } from '../contabilidad/interfaz-config.js';

export function escapeHtml(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatearEstado(estado) {
  const texto = String(estado ?? '').trim();
  const etiquetas = {
    aprobado: 'Aprobado',
    pagado: 'Pagado',
    activo: 'Activo',
    activa: 'Activa',
    abierto: 'Abierto',
    pendiente: 'Pendiente',
    vencido: 'Vencido',
    borrador: 'Borrador',
    cerrado: 'Cerrado',
    anulado: 'Anulado',
    cancelado: 'Cancelado',
    inactivo: 'Inactivo',
    inactiva: 'Inactiva'
  };
  if (etiquetas[texto.toLowerCase()]) return etiquetas[texto.toLowerCase()];
  return texto ? `${texto.charAt(0).toUpperCase()}${texto.slice(1)}` : 'Sin estado';
}

export function insigniaEstado(estado) {
  const clave = String(estado ?? '').toLowerCase();
  const token = PALETA_ESTADOS[clave]?.token ?? '--neutro';
  return `<span class="insignia-estado ${claseEstado(estado)}" data-estado="${escapeHtml(estado)}" data-token="${escapeHtml(token)}">${escapeHtml(formatearEstado(estado))}</span>`;
}

const TRAZOS_ICONOS = {
  logo: '<path d="M4 20V8l8-5 8 5v12"/><path d="M4 20h16"/><path d="M9 20v-6h6v6"/>',
  'layout-dashboard': '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  'chart-pie': '<path d="M21 12a9 9 0 1 1-9-9v9z"/><path d="M21 9a9 9 0 0 0-6-6v6z"/>',
  'book-open': '<path d="M2 5h7a3 3 0 0 1 3 3v11a3 3 0 0 0-3-3H2z"/><path d="M22 5h-7a3 3 0 0 0-3 3v11a3 3 0 0 1 3-3h7z"/>',
  'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h8"/>',
  banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  'bar-chart': '<path d="M3 3v18h18"/><rect x="7" y="11" width="3" height="7"/><rect x="12" y="7" width="3" height="11"/><rect x="17" y="4" width="3" height="14"/>',
  alerta: '<path d="M12 3 2 20h20z"/><path d="M12 9v5M12 17h.01"/>',
  exito: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  informacion: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  guardar: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
  exportar: '<path d="M12 16V3m0 0L8 7m4-4 4 4"/><path d="M4 15v5h16v-5"/>',
  historia: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  llave: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9 2 2-2 2 2 2-3 3-2-2-2 2"/>'
};

export function renderIcono(nombre) {
  const trazo = TRAZOS_ICONOS[nombre] ?? TRAZOS_ICONOS.informacion;
  return `<svg class="icono" data-icono="${escapeHtml(nombre)}" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${trazo}</svg>`;
}

export function renderizarBoton({
  etiqueta = '',
  accion = '',
  destino = '',
  modificador = 'primario',
  deshabilitado = false,
  extra = ''
} = {}) {
  const atributos = [
    'type="button"',
    `class="btn btn-${escapeHtml(modificador)}"`,
    accion ? `data-accion="${escapeHtml(accion)}"` : '',
    destino ? `data-destino="${escapeHtml(destino)}"` : '',
    `aria-label="${escapeHtml(etiqueta)}"`,
    deshabilitado ? 'disabled aria-disabled="true"' : '',
    extra
  ].filter(Boolean).join(' ');
  return `<button ${atributos}>${escapeHtml(etiqueta)}</button>`;
}

export function renderizarOpciones(opciones = [], valor = '') {
  return (Array.isArray(opciones) ? opciones : []).map((opcion) => {
    const entrada = opcion && typeof opcion === 'object'
      ? {
          valor: opcion.valor ?? opcion.value ?? opcion.id ?? opcion.codigo ?? '',
          etiqueta: opcion.etiqueta ?? opcion.label ?? opcion.nombre ?? opcion.texto ?? ''
        }
      : { valor: opcion, etiqueta: opcion };
    const seleccionado = String(entrada.valor) === String(valor ?? '') ? ' selected' : '';
    return `<option value="${escapeHtml(entrada.valor)}"${seleccionado}>${escapeHtml(entrada.etiqueta)}</option>`;
  }).join('');
}

export function datosAccion(accion) {
  return accion ? `data-accion="${escapeHtml(accion)}"` : '';
}

export function formatearMonto(centavos) {
  const valor = typeof centavos === 'number' ? centavos : Number(centavos ?? 0);
  return formatearCLP(Number.isSafeInteger(valor) ? valor : 0);
}

export function formatearFecha(iso) {
  return convertirFecha(iso) || '—';
}
