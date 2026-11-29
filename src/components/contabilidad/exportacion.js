function texto(valor) {
  return String(valor ?? '').trim();
}

export function renderizarAdvertenciaExportacion(mensaje) {
  if (typeof document === 'undefined') return null;
  const contenedor = document.querySelector('[data-advertencia-exportacion]');
  if (!contenedor) return null;
  const contenido = texto(mensaje);
  contenedor.textContent = contenido;
  contenedor.hidden = contenido === '';
  if (contenido !== '') contenedor.dataset.tipo = 'error';
  else delete contenedor.dataset.tipo;
  return contenedor;
}

export function obtenerSeleccionExportacion() {
  if (typeof document === 'undefined') return '';
  const pestanas = document.querySelector('[data-reportes-tabs]');
  if (pestanas) {
    const activa = pestanas.querySelector('[data-reporte][aria-selected="true"]')
      || pestanas.querySelector('[data-reporte].activa')
      || pestanas.querySelector('[data-reporte]');
    if (activa?.dataset.reporte) return texto(activa.dataset.reporte);
  }
  const contenido = document.querySelector('#reportes-contenido');
  return texto(contenido?.dataset.reporte);
}
