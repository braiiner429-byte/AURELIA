export function mountLivingPhotography(scene: HTMLElement) {
  if (!('IntersectionObserver' in window)) return;

  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let listening = false;
  let frame = 0;

  function measure() {
    frame = 0;
    const { top, height } = scene.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, -top / height));
    scene.style.setProperty('--photo-scroll', progress.toFixed(3));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(measure);
  }

  function update() {
    const active = visible && !document.hidden && !motionPreference.matches;
    scene.toggleAttribute('data-photo-active', active);
    if (active === listening) return;
    listening = active;

    if (active) {
      window.addEventListener('scroll', schedule, { passive: true });
      schedule();
    } else {
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }, { threshold: 0.03 }).observe(scene);
  motionPreference.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
}
