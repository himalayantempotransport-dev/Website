(() => {
  const banner = document.querySelector('.partner-banner');
  if (!banner) return;

  const track = banner.querySelector('.partner-track');
  const copy = track.firstElementChild.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  track.append(copy);
  banner.classList.add('is-ready');

  const toggle = banner.querySelector('.partner-toggle');
  toggle.addEventListener('click', () => {
    const paused = banner.classList.toggle('is-paused');
    toggle.setAttribute('aria-label', paused ? 'Play partner banner' : 'Pause partner banner');
  });
})();
