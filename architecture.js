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
  $('#kind').textContent = project.kind;
  article.hidden = false;

const stage = $('.scene');
  const toggle = $('#motion');
  const buttons = [];
  let selected = 0;
  let timer;
  function schedule() {
    clearTimeout(timer);
    toggle.textContent = paused ? 'Play' : 'Pause';
    if (!paused && !document.hidden) {
      timer = setTimeout(() => show((selected+1) % project.moments.length), 4200);
    }
  }
  function show(index) {
    const oldBars = Array.from(stage.querySelectorAll('.scale i'), bar => getComputedStyle(bar).width);
    const oldRows = new Set(Array.from(stage.querySelectorAll('.reading, tbody tr, .console div'), el => el.textContent));
    selected = index;
    const moment = project.moments[index];
    stage.innerHTML = architectureScenes[id](index);
    $('.readout strong').textContent = moment.title;
    $('.readout p').textContent = moment.text;
    buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i===index)));
    if (!paused && !prefers('(prefers-reduced-motion: reduce)')) {
      stage.querySelectorAll('.scale i').forEach((bar,i) => {
        bar.animate([{width:oldBars[i] || '0px'}, {width:bar.style.width}], {duration:800,easing:'ease-out'});
      });
      const changed = Array.from(stage.querySelectorAll('.reading, tbody tr, .console div')).filter(el=>!oldRows.has(el.textContent));
      changed.forEach((el,i) => el.animate([{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}], {duration:350,delay:i*65,fill:'backwards'}));
      stage.querySelectorAll('.cells .filled').forEach((cell,i) => {
        if (!index || id==='ec2-recovery' || id==='brand-logs' || id==='php-fpm')
          cell.animate([{opacity:.15},{opacity:1}], {duration:220,delay:i*15,fill:'backwards'});
      });
    }
    schedule();
  }
  project.moments.forEach(({title,text},i) => {
    const button = document.createElement('button');
    button.type='button';
    button.textContent=title;
    button.onclick=()=>{paused=true;show(i);};
    buttons.push(button);
    $('.moments').append(button);
    const li=document.createElement('li');
    li.textContent=title+'. '+text;
    $('ol').append(li);
  });
  toggle.onclick=()=>{
    paused=!paused;
    if (paused) stage.getAnimations({subtree:true}).forEach(anim=>anim.finish());
    schedule();
  };
  document.addEventListener('visibilitychange',schedule);
  show(0);
})();
