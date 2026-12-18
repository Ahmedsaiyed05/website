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
    article.before('Choose a case study from Projects to view its architecture.');
    return;
  }
  const project = experienceProjects[id];
  const $ = selector => article.querySelector(selector);
  document.title = project.title + ' · Ahmed Saiyed';
  const canonical = document.createElement('link');
  canonical.rel = 'canonical';
  canonical.href = 'https://ahmedsaiyed.site/architecture.html?project=' + id;
  document.head.append(canonical);
  const description = document.createElement('meta');
  description.name = 'description';
  description.content = project.summary;
  document.head.append(description);
  const schema = document.createElement('script');
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: project.title,
    description: project.summary,
    url: canonical.href,
    author: {'@type':'Person', name:'Ahmed Saiyed', url:'https://ahmedsaiyed.site/'}
  });
  document.head.append(schema);
  $('h1').textContent = project.title;
  $('.case-role').textContent = project.role;
  $('.case-description').textContent = project.summary;
  article.hidden = false;

  mountWalkthrough(article, id, paused);
})();
