document.querySelectorAll('.sitio').forEach(function (sitio) {
  const selector = sitio.querySelector('.alternar');
  const botones = selector.querySelectorAll('button');
  const vistas = [sitio.querySelector('.pantallas'), sitio.querySelector('.celulares-fila')];
  function activar(n) {
    botones.forEach((b,i) => {
      b.setAttribute('aria-pressed', String(i === n));
      vistas[i].hidden = i !== n;
    });
  }
  selector.hidden = false;
  botones.forEach((b,i) => b.addEventListener('click', () => activar(i)));
  activar(matchMedia('(max-width: 720px)').matches ? 1 : 0);
});

if (window.HTMLDialogElement) {
  const visor = document.createElement('dialog');
  visor.setAttribute('aria-label', 'Captura ampliada');
  const cerrar = document.createElement('button'), imagen = new Image();
  cerrar.textContent = 'Cerrar ×';
  visor.append(cerrar, imagen);
  document.body.append(visor);
  visor.addEventListener('click', e => {
    if (e.target !== imagen) visor.close();
  });
  document.querySelectorAll('.ampliar').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    imagen.src = a.href;
    imagen.alt = a.firstElementChild.alt;
    visor.showModal();
  }));
}
