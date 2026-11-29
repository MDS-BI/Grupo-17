import { userConfig } from '../module-config.js';
import { aCentavosSeguro, formatearCLP } from '../contabilidad/dinero.js';
import { fechaHoyISO } from '../contabilidad/fechas.js';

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
  if (control.tagName !== 'SELECT') control.value = texto(valor);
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

function crearCampo(etiquetaTexto, id, control) {
  const doc = documentoActivo();
  if (!doc || !control) return null;
  const envoltorio = crearElemento('div', { class: 'campo' });
  envoltorio?.append(crearElemento('label', { for: id }, etiquetaTexto), control);
  return envoltorio;
}

function formularioActivo() {
  const doc = documentoActivo();
  if (!doc) return null;
  return doc.querySelector('[data-formulario="documento"]')
    || doc.querySelector('#formulario-documento')
    || doc.querySelector('form.formulario-documento');
}

export function renderizarFormularioDocumento(config = {}, documento = null) {
  const doc = documentoActivo();
  if (!doc) return null;
  const existente = doc.querySelector('[data-formulario="documento"]');
  if (existente) existente.replaceChildren();
  const formulario = existente || crearElemento('form', {
    class: 'formulario-documento rejilla-formulario',
    'data-formulario': 'documento',
    id: 'formulario-documento',
    novalidate: 'novalidate'
  });
  if (!formulario) return null;
  formulario.className = 'formulario-documento rejilla-formulario';
  formulario.dataset.formulario = 'documento';
  const fechaActual = texto(config?.fechaActual) || fechaHoyISO();
  const estados = Array.isArray(config?.estadosDocumento)
    ? config.estadosDocumento
    : (Array.isArray(userConfig?.estadosDocumento) ? userConfig.estadosDocumento : ['borrador', 'aprobado', 'anulado']);
  const entidades = Array.isArray(config?.entidades) ? config.entidades : [];
  const id = crearControl('input', 'documento-id', 'id', documento?.id, { type: 'hidden' });
  const tipo = crearControl('input', 'documento-tipo', 'tipo', documento?.tipo, {
    type: 'text',
    required: 'required',
    placeholder: 'Factura, boleta, contrato…'
  });
  const serie = crearControl('input', 'documento-serie', 'serie', documento?.serie, { type: 'text' });
  const folio = crearControl('input', 'documento-folio', 'folio', documento?.folio, { type: 'text' });
  const fecha = crearControl('input', 'documento-fecha', 'fecha', documento?.fecha ?? fechaActual, {
    type: 'date',
    required: 'required'
  });
  const entidad = crearControl('select', 'documento-entidad', 'entidadId', documento?.entidadId);
  crearOpciones(entidad, [
    { valor: '', etiqueta: 'Sin tercero' },
    ...entidades.map((entrada) => ({
      valor: texto(entrada?.id),
      etiqueta: texto(entrada?.nombre) || texto(entrada?.id)
    }))
  ], documento?.entidadId);
  const monto = crearControl('input', 'documento-monto', 'monto', documento?.monto, {
    type: 'number',
    min: '0',
    step: '1',
    inputmode: 'numeric',
    placeholder: '0'
  });
  const estado = crearControl('select', 'documento-estado', 'estado', documento?.estado ?? 'borrador');
  crearOpciones(estado, estados.map((valor) => ({ valor: texto(valor), etiqueta: texto(valor) })), documento?.estado ?? 'borrador');
  const notas = crearControl('textarea', 'documento-notas', 'notas', documento?.notas, { rows: '3' });
  const campos = [
    id,
    crearCampo('Tipo de documento', 'documento-tipo', tipo),
    crearCampo('Serie', 'documento-serie', serie),
    crearCampo('Folio', 'documento-folio', folio),
    crearCampo('Fecha', 'documento-fecha', fecha),
    crearCampo('Tercero', 'documento-entidad', entidad),
    crearCampo('Monto', 'documento-monto', monto),
    crearCampo('Estado', 'documento-estado', estado),
    crearCampo('Notas', 'documento-notas', notas)
  ].filter(Boolean);
  formulario.replaceChildren(...campos);
  const vistaPrevia = crearElemento('p', {
    class: 'texto-ayuda',
    'data-vista-previa-monto': ''
  }, texto(documento?.monto) === '' ? '' : formatearCLP(aCentavosSeguro(documento.monto) ?? 0));
  if (vistaPrevia) formulario.appendChild(vistaPrevia);
  if (monto && typeof monto.addEventListener === 'function') {
    monto.addEventListener('input', () => {
      const centavos = aCentavosSeguro(monto.value);
      if (vistaPrevia) vistaPrevia.textContent = centavos === null ? '' : formatearCLP(centavos);
    });
  }
  return formulario;
}

export function leerFormularioDocumento() {
  const formulario = formularioActivo();
  if (!formulario) return null;
  const valor = (id) => texto(formulario.querySelector(`#${id}`)?.value).trim();
  const montoTexto = valor('documento-monto');
  const centavos = aCentavosSeguro(montoTexto);
  return {
    id: valor('documento-id'),
    tipo: valor('documento-tipo'),
    serie: valor('documento-serie'),
    folio: valor('documento-folio'),
    fecha: valor('documento-fecha'),
    entidadId: valor('documento-entidad'),
    monto: montoTexto === '' ? '' : Number(montoTexto),
    montoCentavos: centavos === null ? 0 : centavos,
    estado: valor('documento-estado') || 'borrador',
    notas: valor('documento-notas')
  };
}

export function limpiarFormularioDocumento() {
  const formulario = formularioActivo();
  if (!formulario) return null;
  for (const control of formulario.querySelectorAll('input, select, textarea')) {
    if (control.id === 'documento-fecha') control.value = fechaHoyISO();
    else if (control.id === 'documento-estado') control.selectedIndex = 0;
    else control.value = '';
    control.removeAttribute('aria-invalid');
  }
  const vistaPrevia = formulario.querySelector('[data-vista-previa-monto]');
  if (vistaPrevia) vistaPrevia.textContent = '';
  return formulario;
}
