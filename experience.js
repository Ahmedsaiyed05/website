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
