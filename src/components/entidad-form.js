import { userConfig } from '../module-config.js';
import { formatearRUT } from '../contabilidad/usuarios.js';
import { renderizarCamposPersonalizados } from './campos-personalizados.js';

function documentoActivo() {
  return typeof document === 'undefined' ? null : document;
}

function texto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function crearElemento(etiqueta, atributos = {}, contenido = '') {
  const doc = documentoActivo();
  if (!doc) return null;
  const nodo = doc.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) {
    if (valor !== null && valor !== undefined && valor !== false) nodo.setAttribute(clave, String(valor));
  }
  if (contenido !== '') nodo.textContent = texto(contenido);
  return nodo;
}

function crearCampo(etiquetaTexto, id, control, ayuda = '') {
  const doc = documentoActivo();
  if (!doc || !control) return null;
  const envoltorio = crearElemento('div', { class: 'campo' });
  const etiqueta = crearElemento('label', { for: id }, etiquetaTexto);
  envoltorio?.append(etiqueta, control);
  if (ayuda !== '') envoltorio?.appendChild(crearElemento('p', { class: 'texto-ayuda' }, ayuda));
  return envoltorio;
}

function crearControl(etiqueta, id, nombre, valor, atributos = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const control = doc.createElement(etiqueta);
  control.id = id;
  control.name = nombre;
  control.className = 'control';
  for (const [clave, dato] of Object.entries(atributos)) {
    if (dato !== null && dato !== undefined && dato !== false) control.setAttribute(clave, String(dato));
  }
  if (control.tagName !== 'SELECT' && control.type !== 'checkbox') control.value = texto(valor);
  return control;
}

function crearOpciones(select, opciones, seleccionado) {
  if (!select) return;
  for (const entrada of opciones) {
    const opcion = crearElemento('option', { value: entrada.valor }, entrada.etiqueta);
    if (!opcion) continue;
    if (texto(entrada.valor) === texto(seleccionado)) opcion.setAttribute('selected', 'selected');
    select.appendChild(opcion);
  }
}

function formularioActivo() {
  const doc = documentoActivo();
  if (!doc) return null;
  return doc.querySelector('[data-formulario="entidad"]')
    || doc.querySelector('#formulario-entidad')
    || doc.querySelector('form.formulario-entidad');
}

export function renderizarFormularioEntidad(config = {}, entidad = null) {
  const doc = documentoActivo();
  if (!doc) return null;
  const existente = doc.querySelector('[data-formulario="entidad"]');
  if (existente) existente.replaceChildren();
  const formulario = existente || crearElemento('form', {
    class: 'formulario-entidad rejilla-formulario',
    'data-formulario': 'entidad',
    id: 'formulario-entidad',
    novalidate: 'novalidate'
  });
  if (!formulario) return null;
  formulario.className = 'formulario-entidad rejilla-formulario';
  formulario.dataset.formulario = 'entidad';
  const etiquetaEntidad = texto(config?.etiquetas?.entidad ?? userConfig?.etiquetas?.entidad) || 'Tercero';
  const id = crearControl('input', 'entidad-id', 'id', entidad?.id, { type: 'hidden' });
  const nombre = crearControl('input', 'entidad-nombre', 'nombre', entidad?.nombre, {
    type: 'text',
    required: 'required',
    autocomplete: 'organization'
  });
  const tipo = crearControl('select', 'entidad-tipo', 'tipo', entidad?.tipo ?? 'cliente', { required: 'required' });
  crearOpciones(tipo, [
    { valor: 'cliente', etiqueta: 'Cliente' },
    { valor: 'proveedor', etiqueta: 'Proveedor' }
  ], entidad?.tipo ?? 'cliente');
  const rut = crearControl('input', 'entidad-rut', 'rut', entidad?.rut, {
    type: 'text',
    placeholder: '11.111.111-1',
    autocomplete: 'off'
  });
  const email = crearControl('input', 'entidad-email', 'email', entidad?.email, {
    type: 'email',
    autocomplete: 'email'
  });
  const telefono = crearControl('input', 'entidad-telefono', 'telefono', entidad?.telefono, {
    type: 'tel',
    autocomplete: 'tel'
  });
  const direccion = crearControl('input', 'entidad-direccion', 'direccion', entidad?.direccion, {
    type: 'text',
    autocomplete: 'street-address'
  });
  const activo = crearControl('input', 'entidad-activo', 'activo', 'true', { type: 'checkbox' });
  activo.checked = entidad ? entidad.activo !== false : true;
  const envoltorioActivo = crearElemento('div', { class: 'opcion-check' });
  const etiquetaActivo = crearElemento('label', { for: 'entidad-activo' }, 'Tercero activo');
  envoltorioActivo?.append(activo, etiquetaActivo);
  const campos = renderizarCamposPersonalizados(
    config?.camposPersonalizados ?? userConfig?.camposPersonalizados ?? [],
    entidad?.camposPersonalizados ?? {}
  );
  formulario.replaceChildren(...[
    id,
    crearCampo(`Nombre de ${etiquetaEntidad.toLowerCase()}`, 'entidad-nombre', nombre),
    crearCampo('Tipo', 'entidad-tipo', tipo),
    crearCampo('RUT', 'entidad-rut', rut, 'Se formateará automáticamente al salir del campo.'),
    crearCampo('Correo electrónico', 'entidad-email', email),
    crearCampo('Teléfono', 'entidad-telefono', telefono),
    crearCampo('Dirección', 'entidad-direccion', direccion),
    envoltorioActivo,
    campos
  ].filter(Boolean));
  if (rut && typeof rut.addEventListener === 'function') {
    rut.addEventListener('blur', () => {
      if (texto(rut.value) !== '') rut.value = formatearRUT(rut.value);
    });
  }
  return formulario;
}

export function leerFormularioEntidad() {
  const formulario = formularioActivo();
  if (!formulario) return null;
  const valor = (id) => texto(formulario.querySelector(`#${id}`)?.value).trim();
  const activo = formulario.querySelector('#entidad-activo');
  return {
    id: valor('entidad-id'),
    nombre: valor('entidad-nombre'),
    tipo: valor('entidad-tipo') || 'cliente',
    rut: valor('entidad-rut'),
    email: valor('entidad-email'),
    telefono: valor('entidad-telefono'),
    direccion: valor('entidad-direccion'),
    activo: activo ? Boolean(activo.checked) : true,
    camposPersonalizados: leerCampos(formulario)
  };
}

function leerCampos(formulario) {
  const valores = {};
  for (const control of formulario.querySelectorAll('[data-campo-personalizado]')) {
    const clave = texto(control.dataset.campoPersonalizado);
    if (clave === '') continue;
    valores[clave] = control.type === 'checkbox' ? Boolean(control.checked) : control.value;
  }
  return valores;
}

export function limpiarFormularioEntidad() {
  const formulario = formularioActivo();
  if (!formulario) return null;
  for (const control of formulario.querySelectorAll('input, select, textarea')) {
    if (control.type === 'checkbox') control.checked = control.id === 'entidad-activo';
    else if (control.tagName === 'SELECT') control.selectedIndex = 0;
    else control.value = '';
    control.removeAttribute('aria-invalid');
  }
  const errores = formulario.querySelectorAll('.error-campo, [data-error]');
  for (const error of errores) {
    error.textContent = '';
    if (error.hasAttribute('hidden') === false) error.setAttribute('hidden', 'hidden');
  }
  return formulario;
}
