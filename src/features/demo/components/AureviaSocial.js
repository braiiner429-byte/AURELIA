// SVG inline. Devuelve la función de limpieza para useLayoutEffect.
export function iniciarAurevia(svg, paso = 35) {
  if (!svg || !window.IntersectionObserver || !svg.animate) return () => {};
  const letras = [...svg.querySelectorAll('[data-char]')];
  const linea = svg.querySelector('#divider');
  if (!linea || letras.length !== 21) return () => {};
  const reducir = matchMedia('(prefers-reduced-motion: reduce)');
  let activo = false, efectos = [];
  function limpiar() {
    efectos.forEach(a => a.cancel());
    efectos = [];
  }
  function preparar() {
    limpiar();
    if (reducir.matches) return;
    efectos = [...letras, linea].map((el,i) => {
      const a = el.animate([{opacity:0},{opacity:1}], {
        duration: el === linea ? 165 : 42, delay:i*paso, fill:'both'
      });
      a.pause();
      a.currentTime = 0;
      return a;
    });
    if (activo) efectos.forEach(a => a.play());
  }
  preparar();
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting && activo) {
        activo = false;
        preparar();
      } else if (!activo && e.intersectionRatio >= 0.2) {
        activo = true;
        efectos.forEach(a => a.play());
      }
    }
  }, {threshold:[0,0.2]});
  observer.observe(svg);
  reducir.addEventListener('change', preparar);
  return () => {
    observer.disconnect();
    reducir.removeEventListener('change', preparar);
    limpiar();
  };
}
