function documentoActivo() {
  return typeof document === 'undefined' ? null : document;
}

function texto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function formularioDe(raiz) {
  const doc = documentoActivo();
  const base = raiz ?? doc;
  if (!base) return null;
  return base.querySelector?.('[data-acceso="formulario"]')
    || base.querySelector?.('#pantalla-acceso')
    || doc?.querySelector?.('[data-acceso="formulario"]')
    || null;
}

function asignarError(selector, mensaje, selectorCampo) {
  const doc = documentoActivo();
  if (!doc) return;
  const destino = doc.querySelector(selector);
  if (destino) {
    destino.textContent = texto(mensaje);
    destino.hidden = texto(mensaje) === '';
  }
  const campo = selectorCampo ? doc.querySelector(selectorCampo) : null;
  if (campo) {
    if (texto(mensaje) === '') campo.removeAttribute('aria-invalid');
    else campo.setAttribute('aria-invalid', 'true');
  }
}

function formatearProgresivo(valor) {
  const original = texto(valor);
  const conGuion = original.includes('-');
  const sinPuntos = original.replace(/[\s.]/g, '').toUpperCase();
  const partes = sinPuntos.split('-');
  let cuerpo;
  let digito;
  if (partes.length > 1) {
    cuerpo = partes[0].replace(/\D/g, '');
    digito = partes.slice(1).join('').replace(/[^0-9K]/g, '').slice(0, 1);
  } else {
    const significativo = sinPuntos.replace(/[^0-9K]/g, '');
    if (significativo.length > 8) {
      cuerpo = significativo.slice(0, -1).replace(/\D/g, '');
      digito = significativo.slice(-1);
    } else {
      cuerpo = significativo.replace(/\D/g, '');
      digito = '';
    }
  }
  cuerpo = cuerpo.slice(0, 8);
  const agrupado = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (digito !== '') return `${agrupado}-${digito}`;
  if (conGuion) return `${agrupado}-`;
  return agrupado;
}

function posicionDestino(original, formateado, posicion) {
  if (!Number.isFinite(posicion)) return formateado.length;
  const objetivo = original.slice(0, posicion).replace(/[.\-\s]/g, '').length;
  if (objetivo === 0) return 0;
  let contados = 0;
  for (let indice = 0; indice < formateado.length; indice += 1) {
    if (/[0-9Kk]/.test(formateado[indice])) {
      contados += 1;
      if (contados >= objetivo) return indice + 1;
    }
  }
  return formateado.length;
}

export function renderizarAcceso(raiz = null) {
  const doc = documentoActivo();
  const base = raiz ?? doc;
  if (!base) return null;
  const formulario = formularioDe(base);
  if (!formulario) return null;
  formulario.hidden = false;
  const app = doc?.querySelector('#pantalla-app') || doc?.querySelector('.app-shell');
  if (app) app.hidden = true;
  limpiarErroresAcceso();
  return formulario;
}

export function leerFormularioAcceso() {
  const doc = documentoActivo();
  if (!doc) return { rut: '', contraseña: '' };
  const campoRUT = doc.querySelector('[data-acceso="rut"]') || doc.querySelector('#acceso-rut');
  const campoContraseña = doc.querySelector('[data-acceso="contraseña"]') || doc.querySelector('#acceso-contraseña');
  return {
    rut: texto(campoRUT?.value).trim(),
    contraseña: texto(campoContraseña?.value)
  };
}

export function mostrarErroresAcceso(errores = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const datos = errores && typeof errores === 'object' ? errores : { general: texto(errores) };
  asignarError('#error-acceso-rut', datos.rut ?? datos.rutError, '[data-acceso="rut"]');
  asignarError('#error-acceso-contraseña', datos.contraseña ?? datos.contrasena ?? datos.password, '[data-acceso="contraseña"]');
  asignarError('#error-acceso-general', datos.general ?? datos.error ?? datos.mensaje);
  return formularioDe(doc);
}

export function limpiarErroresAcceso() {
  const doc = documentoActivo();
  if (!doc) return null;
  asignarError('#error-acceso-rut', '', '[data-acceso="rut"]');
  asignarError('#error-acceso-contraseña', '', '[data-acceso="contraseña"]');
  asignarError('#error-acceso-general', '');
  return formularioDe(doc);
}

export function formatearRUTEnCampo(campo) {
  const elemento = campo?.target ?? campo;
  if (!elemento || typeof elemento.value !== 'string') return null;
  const original = elemento.value;
  const formateado = formatearProgresivo(original);
  if (formateado === original) return elemento;
  const posicion = Number.isFinite(elemento.selectionStart) ? elemento.selectionStart : formateado.length;
  const destino = posicionDestino(original, formateado, posicion);
  elemento.value = formateado;
  if (typeof elemento.setSelectionRange === 'function') {
    elemento.setSelectionRange(destino, destino);
  }
  return elemento;
}
