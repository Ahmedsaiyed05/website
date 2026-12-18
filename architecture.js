(() => {
  const root = document.documentElement;
  const prefers = query => matchMedia(query).matches;
  let light = prefers('(prefers-color-scheme: light)');
  let paused = prefers('(prefers-reduced-motion: reduce)');
  try {
    const theme = localStorage.getItem('theme');
    if (theme) light = theme === 'light';
    const motion = localStorage.getItem('motion');
    if (motion) paused = motion === 'reduced';
  } catch {}
  root.dataset.theme = light ? 'light' : 'dark';
  const article = document.querySelector('article');
  const id = new URLSearchParams(location.search).get('project');
  if (!Object.hasOwn(experienceProjects, id)) {
    article.before('Choose an Experience entry to open its architecture.');
    return;
  }
  const project = experienceProjects[id];
  const $ = selector => article.querySelector(selector);
  document.title = project.title + ' · Ahmed Saiyed';
  $('h1').textContent = project.title;
  $('.case-role').textContent = project.role;
  $('.case-description').textContent = project.summary;
  article.hidden = false;

  mountWalkthrough(article, id, paused);
})();
