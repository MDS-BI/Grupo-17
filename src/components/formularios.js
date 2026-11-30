import { aCentavos, obtenerPesos, sumarCentavos } from '../contabilidad/dinero.js';
import { atributos, escapeHtml, formatearCentavos, renderBoton } from './utiles.js';

const TIPOS_CUENTA = ['activo', 'pasivo', 'patrimonio', 'ingreso', 'gasto'];
const ESTADOS_CUENTA = ['activa', 'inactiva'];
const ESTADOS_ASIENTO = ['borrador', 'aprobado', 'cancelado'];
const ESTADOS_PAGO = ['pendiente', 'pagado', 'anulado'];
const ESTADOS_PERIODO = ['abierto', 'cerrado'];
const TIPOS_PAGO = ['pago', 'cobro'];
const METODOS_PAGO = ['transferencia', 'efectivo', 'cheque', 'otro'];

function texto(valor) {
  return String(valor ?? '').trim();
}

function objeto(valor) {
  return valor && typeof valor === 'object' ? valor : {};
}

function lista(valor) {
  return Array.isArray(valor) ? valor : [];
}

function valorDe(registro, ...claves) {
  for (const clave of claves) {
    if (registro && registro[clave] !== undefined && registro[clave] !== null) return registro[clave];
  }
  return '';
}

function centavosDe(valor) {
  if (Number.isInteger(valor)) return valor;
  try {
    return aCentavos(valor ?? 0);
  } catch {
    return 0;
  }
}

function opcionesSimples(valores, seleccionado) {
  return valores.map((valor) => {
    const normalizado = texto(valor?.valor ?? valor?.id ?? valor);
    const etiqueta = texto(valor?.etiqueta) || normalizado;
    return `<option value="${escapeHtml(normalizado)}"${normalizado === texto(seleccionado) ? ' selected' : ''}>${escapeHtml(etiqueta)}</option>`;
  }).join('');
}

function opcionesRegistros({ registros = [], seleccionado = '', obtenerValor, obtenerEtiqueta, textoVacio = 'Sin selección' }) {
  const opciones = [
    `<option value="">${escapeHtml(textoVacio)}</option>`,
    ...lista(registros).map((registro) => {
      const valor = texto(obtenerValor(registro));
      return `<option value="${escapeHtml(valor)}"${valor === texto(seleccionado) ? ' selected' : ''}>${escapeHtml(texto(obtenerEtiqueta(registro)))}</option>`;
    })
  ];
  return opciones.join('');
}

function campo({ id, nombre, etiqueta, tipo = 'text', valor = '', requerido = false, extras = {} }) {
  const atributosCampo = {
    id,
    name: nombre,
    type: tipo,
    value: valor,
    required: requerido ? true : undefined,
    ...extras
  };
  return `<div class="campo-formulario"><label for="${escapeHtml(id)}">${escapeHtml(etiqueta)}</label><input${atributos(atributosCampo)}></div>`;
}

function selector({ id, nombre, etiqueta, contenido, extras = {} }) {
  return `<div class="campo-formulario"><label for="${escapeHtml(id)}">${escapeHtml(etiqueta)}</label><select${atributos({ id, name: nombre, ...extras })}>${contenido}</select></div>`;
}

function area({ id, nombre, etiqueta, valor = '' }) {
  return `<div class="campo-formulario"><label for="${escapeHtml(id)}">${escapeHtml(etiqueta)}</label><textarea${atributos({ id, name: nombre, rows: 3 })}>${escapeHtml(valor)}</textarea></div>`;
}

function nombreCuenta(cuenta) {
  return `${texto(valorDe(cuenta, 'code', 'codigo'))} ${texto(valorDe(cuenta, 'name', 'nombre'))}`.trim() || 'Cuenta sin nombre';
}

export function renderFormularioCuenta(cuenta = {}, cuentas = []) {
  const registro = objeto(cuenta);
  const id = texto(valorDe(registro, 'id'));
  const codigo = texto(valorDe(registro, 'code', 'codigo'));
  const nombre = texto(valorDe(registro, 'name', 'nombre'));
  const descripcion = texto(valorDe(registro, 'description', 'descripcion'));
  const tipo = texto(valorDe(registro, 'type', 'tipo')) || 'activo';
  const padre = texto(valorDe(registro, 'parent_id', 'padreId'));
  const estado = texto(valorDe(registro, 'status', 'estado')) || 'activa';
  const posiblesPadres = lista(cuentas).filter((candidato) => texto(candidato?.id) !== id);

  return `<form id="form-cuenta" class="formulario formulario-cuenta" data-formulario="cuenta" novalidate>
  <h2>Crear o editar cuenta contable</h2>
  <input${atributos({ type: 'hidden', id: 'input-id-cuenta', name: 'id', value: id })}>
  <div class="rejilla-formulario">
    ${campo({ id: 'input-codigo-cuenta', nombre: 'code', etiqueta: 'Código', valor: codigo, requerido: true })}
    ${campo({ id: 'input-nombre-cuenta', nombre: 'name', etiqueta: 'Nombre', valor: nombre, requerido: true })}
    ${selector({
      id: 'select-tipo-cuenta',
      nombre: 'type',
      etiqueta: 'Tipo',
      contenido: opcionesSimples(TIPOS_CUENTA, tipo)
    })}
    ${selector({
      id: 'select-cuenta-padre',
      nombre: 'parent_id',
      etiqueta: 'Cuenta padre',
      contenido: opcionesRegistros({
        registros: posiblesPadres,
        seleccionado: padre,
        obtenerValor: (candidato) => valorDe(candidato, 'id'),
        obtenerEtiqueta: nombreCuenta,
        textoVacio: 'Sin cuenta padre'
      })
    })}
    ${selector({
      id: 'select-estado-cuenta',
      nombre: 'status',
      etiqueta: 'Estado',
      contenido: opcionesSimples(ESTADOS_CUENTA, estado)
    })}
  </div>
  ${area({ id: 'input-descripcion-cuenta', nombre: 'description', etiqueta: 'Descripción', valor: descripcion })}
  ${renderBoton({
    id: 'btn-guardar-cuenta',
    texto: 'Guardar cuenta',
    accion: 'guardarCuenta',
    variante: 'primario'
  })}
</form>`;
}

function opcionesCuentas(cuentas, seleccionado) {
  return opcionesRegistros({
    registros: cuentas,
    seleccionado,
    obtenerValor: (cuenta) => valorDe(cuenta, 'id', 'code', 'codigo'),
    obtenerEtiqueta: (cuenta) => {
      const valor = nombreCuenta(cuenta);
      return valor === 'Cuenta sin nombre' ? texto(cuenta) : valor;
    },
    textoVacio: 'Seleccione una cuenta'
  });
}

function opcionesPeriodos(periodos, seleccionado) {
  return opcionesRegistros({
    registros: periodos,
    seleccionado,
    obtenerValor: (periodo) => valorDe(periodo, 'id', 'name', 'nombre'),
    obtenerEtiqueta: (periodo) => texto(valorDe(periodo, 'name', 'nombre')) || texto(periodo),
    textoVacio: 'Seleccione un periodo'
  });
}

function lineasPorDefecto(lineas) {
  return lista(lineas).length ? lista(lineas) : [{}, {}];
}

export function renderFormularioAsiento(asiento = {}, lineas = [], cuentas = [], periodos = []) {
  const registro = objeto(asiento);
  const id = texto(valorDe(registro, 'id'));
  const numero = texto(valorDe(registro, 'numero'));
  const serie = texto(valorDe(registro, 'series', 'serie')) || 'DI';
  const folio = texto(valorDe(registro, 'folio'));
  const fecha = texto(valorDe(registro, 'date', 'fecha'));
  const periodo = texto(valorDe(registro, 'period_id', 'periodoId'));
  const concepto = texto(valorDe(registro, 'concept', 'concepto', 'glosa'));
  const nota = texto(valorDe(registro, 'notes', 'notas'));
  const estado = texto(valorDe(registro, 'status', 'estado')) || 'borrador';
  const lineasNormalizadas = lineasPorDefecto(lineas);
  const filasLineas = lineasNormalizadas.map((linea, indice) => {
    const cuenta = objeto(linea);
    const cuentaId = texto(valorDe(cuenta, 'cuenta_id', 'idCuenta', 'cuenta'));
    const glosa = texto(valorDe(cuenta, 'concept', 'concepto'));
    const debe = obtenerPesos(centavosDe(valorDe(cuenta, 'debit', 'debito')));
    const haber = obtenerPesos(centavosDe(valorDe(cuenta, 'credit', 'credito')));
    return `<tr data-linea="${indice}" data-id-linea="${escapeHtml(texto(valorDe(cuenta, 'id')))}">
      <td><label class="etiqueta-oculta" for="linea-cuenta-${indice}">Cuenta de la línea ${indice + 1}</label><select id="linea-cuenta-${indice}" name="lineas[${indice}][cuenta_id]" data-linea="${indice}" data-campo="cuenta_id">${opcionesRegistros({
        registros: cuentas,
        seleccionado: cuentaId,
        obtenerValor: (item) => valorDe(item, 'id', 'code', 'codigo'),
        obtenerEtiqueta: nombreCuenta,
        textoVacio: 'Seleccione una cuenta'
      })}</select></td>
      <td><label class="etiqueta-oculta" for="linea-glosa-${indice}">Glosa de la línea ${indice + 1}</label><input id="linea-glosa-${indice}" name="lineas[${indice}][concept]" type="text" value="${escapeHtml(glosa)}" data-linea="${indice}" data-campo="concept"></td>
      <td><label class="etiqueta-oculta" for="linea-debito-${indice}">Débito de la línea ${indice + 1}</label><input id="linea-debito-${indice}" name="lineas[${indice}][debit]" type="number" min="0" step="0.01" value="${escapeHtml(debe)}" data-linea="${indice}" data-campo="debit"></td>
      <td><label class="etiqueta-oculta" for="linea-credito-${indice}">Crédito de la línea ${indice + 1}</label><input id="linea-credito-${indice}" name="lineas[${indice}][credit]" type="number" min="0" step="0.01" value="${escapeHtml(haber)}" data-linea="${indice}" data-campo="credit"></td>
    </tr>`;
  }).join('');
  const totalDebe = sumarCentavos(lineasNormalizadas.map((linea) => centavosDe(valorDe(linea, 'debit', 'debito'))));
  const totalHaber = sumarCentavos(lineasNormalizadas.map((linea) => centavosDe(valorDe(linea, 'credit', 'credito'))));
  const diferencia = sumarCentavos([totalDebe, -totalHaber]);

  return `<form id="form-asiento" class="formulario formulario-asiento" data-formulario="asiento" novalidate>
  <h2>Crear o editar asiento contable</h2>
  <input${atributos({ type: 'hidden', id: 'input-id-asiento', name: 'id', value: id })}>
  <div class="rejilla-formulario">
    ${campo({ id: 'input-numero-asiento', nombre: 'numero', etiqueta: 'Número', valor: numero })}
    ${campo({ id: 'input-serie-asiento', nombre: 'series', etiqueta: 'Serie', valor: serie })}
    ${campo({ id: 'input-folio-asiento', nombre: 'folio', etiqueta: 'Folio', valor: folio })}
    ${campo({ id: 'input-fecha-asiento', nombre: 'date', etiqueta: 'Fecha', tipo: 'date', valor: fecha, requerido: true })}
    ${selector({
      id: 'select-periodo-asiento',
      nombre: 'period_id',
      etiqueta: 'Periodo contable',
      contenido: opcionesPeriodos(periodos, periodo)
    })}
    ${selector({
      id: 'select-estado-asiento',
      nombre: 'status',
      etiqueta: 'Estado',
      contenido: opcionesSimples(ESTADOS_ASIENTO, estado)
    })}
  </div>
  ${campo({ id: 'input-glosa-asiento', nombre: 'concept', etiqueta: 'Glosa', valor: concepto, requerido: true })}
  <section class="lineas-asiento" aria-label="Líneas del asiento">
    <div class="cabecera-lineas">
      <h3>Líneas del asiento</h3>
      ${renderBoton({ id: 'btn-agregar-linea', texto: 'Agregar línea', accion: 'agregarLinea', variante: 'secundario' })}
    </div>
    <div class="contenedor-tabla"><table id="tabla-lineas-asiento" class="tabla-datos"><thead><tr><th scope="col">Cuenta</th><th scope="col">Glosa</th><th scope="col">Débito (CLP)</th><th scope="col">Crédito (CLP)</th></tr></thead><tbody id="lineas-asiento">${filasLineas}</tbody></table></div>
    <div class="totales-asiento">
      <p>Total débito: <output id="asiento-total-debitos">${escapeHtml(formatearCentavos(totalDebe))}</output></p>
      <p>Total crédito: <output id="asiento-total-creditos">${escapeHtml(formatearCentavos(totalHaber))}</output></p>
      <p>Diferencia: <output id="asiento-diferencia">${escapeHtml(formatearCentavos(diferencia))}</output></p>
    </div>
  </section>
  ${area({ id: 'input-notas-asiento', nombre: 'notes', etiqueta: 'Notas', valor: nota })}
  ${renderBoton({ id: 'btn-guardar-asiento', texto: 'Guardar asiento', accion: 'guardarAsiento', variante: 'primario' })}
</form>`;
}

export function renderFormularioPago(pago = {}, entidades = [], periodos = []) {
  const registro = objeto(pago);
  const id = texto(valorDe(registro, 'id'));
  const numero = texto(valorDe(registro, 'numero'));
  const tipo = texto(valorDe(registro, 'tipo')) || 'pago';
  const fecha = texto(valorDe(registro, 'date', 'fecha'));
  const vencimiento = texto(valorDe(registro, 'fechaVencimiento', 'vencimiento'));
  const entidad = texto(valorDe(registro, 'entity_id', 'entidadId'));
  const asiento = texto(valorDe(registro, 'asiento_id', 'asientoId'));
  const monto = obtenerPesos(centavosDe(valorDe(registro, 'amount', 'monto')));
  const metodo = texto(valorDe(registro, 'method', 'metodo')) || 'transferencia';
  const estado = texto(valorDe(registro, 'status', 'estado')) || 'pendiente';
  const nota = texto(valorDe(registro, 'notes', 'notas'));
  const periodo = texto(valorDe(registro, 'period_id', 'periodoId'));

  return `<form id="form-pago" class="formulario formulario-pago" data-formulario="pago" novalidate>
  <h2>Crear o editar pago o cobro</h2>
  <input${atributos({ type: 'hidden', id: 'input-id-pago', name: 'id', value: id })}>
  <div class="rejilla-formulario">
    ${campo({ id: 'input-numero-pago', nombre: 'numero', etiqueta: 'Número', valor: numero })}
    ${selector({
      id: 'select-tipo-pago',
      nombre: 'tipo',
      etiqueta: 'Tipo',
      contenido: opcionesSimples(TIPOS_PAGO, tipo)
    })}
    ${campo({ id: 'input-fecha-pago', nombre: 'date', etiqueta: 'Fecha', tipo: 'date', valor: fecha, requerido: true })}
    ${campo({ id: 'input-vencimiento-pago', nombre: 'fechaVencimiento', etiqueta: 'Vencimiento', tipo: 'date', valor: vencimiento })}
    ${selector({
      id: 'select-entidad-pago',
      nombre: 'entity_id',
      etiqueta: 'Tercero',
      contenido: opcionesRegistros({
        registros: entidades,
        seleccionado: entidad,
        obtenerValor: (item) => valorDe(item, 'id', 'entity_id', 'entidadId'),
        obtenerEtiqueta: (item) => texto(valorDe(item, 'name', 'nombre')) || texto(valorDe(item, 'code', 'codigo')),
        textoVacio: 'Seleccione un tercero'
      })
    })}
    ${selector({
      id: 'select-periodo-pago',
      nombre: 'periodo',
      etiqueta: 'Periodo contable',
      contenido: opcionesPeriodos(periodos, periodo)
    })}
    ${campo({ id: 'input-monto-pago', nombre: 'amount', etiqueta: 'Importe (CLP)', tipo: 'number', valor: monto, requerido: true, extras: { min: 0, step: '0.01' } })}
    ${selector({
      id: 'select-metodo-pago',
      nombre: 'method',
      etiqueta: 'Medio de pago',
      contenido: opcionesSimples(METODOS_PAGO, metodo)
    })}
    ${campo({ id: 'input-asiento-pago', nombre: 'asiento_id', etiqueta: 'Asiento vinculado', valor: asiento })}
    ${selector({
      id: 'select-estado-pago',
      nombre: 'status',
      etiqueta: 'Estado',
      contenido: opcionesSimples(ESTADOS_PAGO, estado)
    })}
  </div>
  ${area({ id: 'input-notas-pago', nombre: 'notes', etiqueta: 'Notas', valor: nota })}
  ${renderBoton({ id: 'btn-guardar-pago', texto: 'Guardar pago o cobro', accion: 'guardarPago', variante: 'primario' })}
</form>`;
}

export function renderFormularioPeriodo(periodo = {}) {
  const registro = objeto(periodo);
  const id = texto(valorDe(registro, 'id'));
  const nombre = texto(valorDe(registro, 'name', 'nombre'));
  const inicio = texto(valorDe(registro, 'startDate', 'fechaInicio'));
  const fin = texto(valorDe(registro, 'endDate', 'fechaFin'));
  const estado = texto(valorDe(registro, 'status', 'estado')) || 'abierto';

  return `<form id="form-periodo" class="formulario formulario-periodo" data-formulario="periodo" novalidate>
  <h2>Crear o editar periodo contable</h2>
  <input${atributos({ type: 'hidden', id: 'input-id-periodo', name: 'id', value: id })}>
  <div class="rejilla-formulario">
    ${campo({ id: 'input-nombre-periodo', nombre: 'name', etiqueta: 'Nombre', valor: nombre, requerido: true })}
    ${campo({ id: 'input-fecha-inicio-periodo', nombre: 'startDate', etiqueta: 'Inicio', tipo: 'date', valor: inicio, requerido: true })}
    ${campo({ id: 'input-fecha-fin-periodo', nombre: 'endDate', etiqueta: 'Fin', tipo: 'date', valor: fin, requerido: true })}
    ${selector({
      id: 'select-estado-periodo',
      nombre: 'status',
      etiqueta: 'Estado',
      contenido: opcionesSimples(ESTADOS_PERIODO, estado)
    })}
  </div>
  ${renderBoton({ id: 'btn-guardar-periodo', texto: 'Guardar periodo', accion: 'guardarPeriodo', variante: 'primario' })}
</form>`;
}
