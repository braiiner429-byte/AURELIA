(() => {
  const key = 'aurevia-experience';
  const connection = navigator.connection;

  function updateHint() {
    let mode;
    try {
      mode = localStorage.getItem(key);
    } catch {
      // En navegación privada el selector sigue funcionando como enlace.
    }
    const slow = connection?.saveData || ['slow-2g', '2g', '3g'].includes(connection?.effectiveType);
    document.documentElement.dataset.aureviaLiteHint =
      mode === 'lite' ? 'saved' : !mode && slow ? 'slow' : 'off';
  }

  updateHint();
  connection?.addEventListener?.('change', updateHint);
  window.addEventListener('storage', (event) => {
    if (event.key === key) updateHint();
  });
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const mode = event.target?.closest?.('[data-aurevia-experience]')?.dataset.aureviaExperience;
    if (mode !== 'lite' && mode !== 'full') return;
    try {
      localStorage.setItem(key, mode);
    } catch {
      // La navegación continúa aunque el almacenamiento esté deshabilitado.
    }
  });
})();
