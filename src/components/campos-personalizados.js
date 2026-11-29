function documentoActivo() {
  return typeof document === 'undefined' ? null : document;
}

function texto(valor) {
  return valor === null || valor === undefined ? '' : String(valor);
}

function normalizarClave(valor) {
  return texto(valor).trim().replace(/[^a-zA-Z0-9_-]/g, '-');
}

function tipoDeControl(valor) {
  const tipo = texto(valor).toLowerCase();
  if (['seleccion', 'select', 'lista', 'choice'].includes(tipo)) return 'select';
  if (['area', 'textarea', 'texto-largo', 'multilinea'].includes(tipo)) return 'textarea';
  if (['booleano', 'checkbox', 'logico'].includes(tipo)) return 'checkbox';
  if (['numero', 'number', 'decimal', 'entero'].includes(tipo)) return 'number';
  if (['fecha', 'date', 'calendar'].includes(tipo)) return 'date';
  if (['correo', 'email'].includes(tipo)) return 'email';
  return 'text';
}

function opcionesDe(campo) {
  const opciones = campo?.opciones ?? campo?.options ?? [];
  if (!Array.isArray(opciones)) return [];
  return opciones.map((opcion) => {
    if (opcion && typeof opcion === 'object') {
      return {
        valor: texto(opcion.valor ?? opcion.value ?? opcion.id),
        etiqueta: texto(opcion.etiqueta ?? opcion.label ?? opcion.nombre ?? opcion.valor ?? opcion.value)
      };
    }
    return { valor: texto(opcion), etiqueta: texto(opcion) };
  });
}

function crearControl(tipo, campo, id, valor) {
  const doc = documentoActivo();
  if (!doc) return null;
  let control;
  if (tipo === 'select') {
    control = doc.createElement('select');
    if (campo?.vac ?? campo?.placeholder) {
      const opcionInicial = doc.createElement('option');
      opcionInicial.value = '';
      opcionInicial.textContent = texto(campo.vac ?? campo.placeholder);
      control.appendChild(opcionInicial);
    }
    for (const opcion of opcionesDe(campo)) {
      const elemento = doc.createElement('option');
      elemento.value = opcion.valor;
      elemento.textContent = opcion.etiqueta;
      control.appendChild(elemento);
    }
  } else if (tipo === 'textarea') {
    control = doc.createElement('textarea');
    control.rows = Number(campo?.filas ?? campo?.rows ?? 2);
  } else {
    control = doc.createElement('input');
    control.type = tipo;
    if (tipo === 'checkbox') control.checked = valor === true || valor === 'true' || valor === 1;
  }
  control.id = id;
  control.name = texto(campo?.nombre ?? campo?.clave ?? campo?.name ?? campo?.id ?? id);
  control.dataset.campoPersonalizado = texto(campo?.clave ?? campo?.id ?? campo?.name ?? campo?.nombre ?? control.name);
  control.className = 'control';
  if (campo?.requerido === true || campo?.required === true) control.required = true;
  if (tipo !== 'checkbox') control.value = texto(valor);
  return control;
}

export function renderizarCamposPersonalizados(campos, valores = {}) {
  const doc = documentoActivo();
  if (!doc) return null;
  const existente = doc.querySelector('[data-campos-personalizados]');
  if (existente) existente.replaceChildren();
  const contenedor = existente || doc.createElement('div');
  contenedor.className = 'campos-personalizados rejilla-formulario';
  contenedor.dataset.camposPersonalizados = '';
  const lista = Array.isArray(campos) ? campos : [];
  for (const campo of lista) {
    if (!campo || typeof campo !== 'object' || campo.visible === false || campo.oculto === true) continue;
    const clave = texto(campo.clave ?? campo.id ?? campo.name ?? campo.nombre);
    if (clave.trim() === '') continue;
    const id = `campo-personalizado-${normalizarClave(clave)}`;
    const valor = Object.hasOwn(valores, clave) ? valores[clave] : (campo.valor ?? campo.value ?? '');
    const control = crearControl(tipoDeControl(campo.tipo ?? campo.type), campo, id, valor);
    if (!control) continue;
    const envoltorio = doc.createElement('div');
    envoltorio.className = control.type === 'checkbox' ? 'opcion-check' : 'campo';
    const etiqueta = doc.createElement('label');
    etiqueta.htmlFor = id;
    etiqueta.textContent = texto(campo.etiqueta ?? campo.label ?? clave);
    if (control.type === 'checkbox') {
      envoltorio.append(control, etiqueta);
    } else {
      envoltorio.append(etiqueta, control);
    }
    const ayuda = texto(campo.ayuda ?? campo.help ?? campo.descripcion);
    if (ayuda !== '') {
      const nota = doc.createElement('p');
      nota.className = 'texto-ayuda';
      nota.textContent = ayuda;
      envoltorio.appendChild(nota);
    }
    contenedor.appendChild(envoltorio);
  }
  return contenedor;
}

export function leerCamposPersonalizados(raiz = null) {
  const doc = documentoActivo();
  const base = raiz ?? doc;
  if (!base || typeof base.querySelectorAll !== 'function') return {};
  const valores = {};
  for (const control of base.querySelectorAll('[data-campo-personalizado]')) {
    const clave = texto(control.dataset.campoPersonalizado);
    if (clave === '') continue;
    valores[clave] = control.type === 'checkbox' ? Boolean(control.checked) : control.value;
  }
  return valores;
}
