(() => {
  const section = document.querySelector('#experience');
  const roles = section.querySelectorAll('.career-nav button');
  for (const role of roles) {
    role.addEventListener('click', () => {
      for (const button of roles) {
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        const active = button === role;
        button.setAttribute('aria-pressed', String(active));
        panel.hidden = !active;
        if (!active) panel.querySelectorAll('.project-row[open]').forEach(row => row.open = false);
      }
    });
  }
})();

(() => {
  const profile = document.querySelector('.achievements');
  const statements = Array.from(profile.children);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (document.documentElement.dataset.motion === 'reduced' || reduced.matches) return;

  // Stack the lines in one grid cell so longer statements reserve their space.
  statements.forEach((line, index) => {
    line.setAttribute('aria-hidden', String(index !== 0));
    line.hidden = false;
  });
  let current = 0;
  let timer;
  function rotate() {
    const previous = statements[current];
    current = (current + 1) % statements.length;
    const next = statements[current];
    previous.setAttribute('aria-hidden', 'true');
    next.setAttribute('aria-hidden', 'false');
    previous.animate([{opacity:1}, {opacity:0, transform:'translateY(-5px)'}], 220);
    next.animate([{opacity:0, transform:'translateY(6px)'}, {opacity:1, transform:'none'}],
      {duration:360, delay:220, easing:'ease-out', fill:'backwards'});
  }
  function updatePlayback() {
    clearInterval(timer);
    if (!document.hidden && !reduced.matches) timer = setInterval(rotate, 4600);
  }
  document.addEventListener('visibilitychange', updatePlayback);
  reduced.addEventListener('change', updatePlayback);
  updatePlayback();
})();
