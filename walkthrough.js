function mountWalkthrough(container, id, paused) {
  const project = experienceProjects[id];
  const $ = selector => container.querySelector(selector);
  const stage = $('.scene');
  const toggle = $('.playback');
  const buttons = [];
  const progress = document.createElement('span');
  progress.className = 'step-progress';
  progress.setAttribute('aria-hidden', 'true');
  $('.readout').prepend(progress);
  $('.diagram-kind').textContent = project.kind;

  let selected = 0;
  let animations = [];
  let clock;
  let disposed = false;
  const duration = 4600;

  function animate(element, frames, time, delay = 0, easing = 'ease-out') {
    const animation = element.animate(frames, {duration: time, delay, easing, fill: 'backwards'});
    animations.push(animation);
    return animation;
  }

  function syncPlayback() {
    toggle.textContent = paused ? 'Play' : 'Pause';
    toggle.dataset.paused = String(paused);
    for (const animation of animations) {
      if (animation.playState === 'finished') continue;
      if (paused || document.hidden) animation.pause();
      else if (animation.playState === 'paused') animation.play();
    }
  }

  function stop() {
    if (clock) clock.onfinish = null;
    for (const animation of animations) animation.cancel();
    animations = [];
    clock = null;
  }

  function animateScene(previous) {
    const all = selector => Array.from(stage.querySelectorAll(selector));
    const prior = selector => previous ? Array.from(previous.querySelectorAll(selector)) : [];
    const records = '.reading, tbody tr, .console div, .tree span, .tag, .browser-frame h4, .metric';
    const seen = new Set(prior(records).map(el => el.textContent));
    const changed = all(records).filter(el => !seen.has(el.textContent));
    const interval = Math.min(450, 2400 / Math.max(1, changed.length));
    changed.forEach((el, i) => {
      const delay = interval * i;
      if (el.matches('.console div, .tree span')) {
        animate(el, [{clipPath:'inset(0 100% 0 0)'}, {clipPath:'inset(0)'}], 650, delay, 'linear');
      } else {
        animate(el, [{opacity:.25, transform:'translateY(5px)'}, {opacity:1, transform:'none'}], 500, delay);
        if (el.matches('.reading, tr')) {
          animate(el, [{backgroundColor:'color-mix(in srgb, var(--ok) 14%, transparent)'}, {backgroundColor:'transparent'}], 1250, delay);
        }
      }
    });

    // The paired probes share a time scale. Their finish times show the latency gap.
    all('.scale i').forEach((bar, i) => {
      const target = Number(bar.dataset.width);
      if (id === 'timing-probes') {
        animate(bar, [{transform:'scaleX(0)'},{transform:'scaleX(1)'}], target * 32, 0, 'linear');
      } else if (id === 'ops-agent-cost' && selected === 3 && i === 1) {
        animate(bar, [{width:'100%'},{width:target+'%'}], 1900);
      } else if (!selected) {
        animate(bar, [{transform:'scaleX(0)'},{transform:'scaleX(1)'}], 1100);
      }
    });

    // Show newly allocated resources and the release of saturated worker slots.
    const previousCells = prior('.cells i');
    all('.cells i').forEach((cell, i) => {
      const before = previousCells[i];
      if (cell.className === before?.className) return;
      if (cell.classList.contains('filled')) {
        animate(cell, [{opacity:.12,transform:'scale(.6)'},{opacity:1,transform:'scale(1)'}], 400, i*46);
      } else if (before?.classList.contains('filled')) {
        animate(cell, [{backgroundColor:'#ca6262'}, {backgroundColor:'var(--chip)'}], 500, i*55);
      }
    });
    const priorTrend = prior('.trend i');
    all('.trend i').forEach((bar,i) => {
      if (bar.style.height !== priorTrend[i]?.style.height) {
        animate(bar, [{transform:'scaleY(0)'},{transform:'scaleY(1)'}], 420, i*235);
      }
    });
    if ($('.donut')) {
      animate($('.donut'), [{transform:'rotate(-90deg) scale(.65)',opacity:0},{transform:'none',opacity:1}], 900);
    }
    if (id === 'branch-previews' && selected === 6 && previous) {
      const slot = $('.namespace');
      const removed = previous.querySelector('.namespace').cloneNode(true);
      slot.replaceChildren(removed, ...slot.childNodes);
      removed.className = 'released-services';
      removed.querySelectorAll('.reading').forEach((el,i) => {
        animate(el, [{opacity:1},{opacity:0}], 500, (2-i)*320).effect.updateTiming({fill:'forwards'});
      });
      const collapse = animate(removed, [{height:removed.offsetHeight+'px'},{height:'0px'}], 450, 1200);
      collapse.onfinish = () => removed.remove();
    }
  }

  function show(index) {
    stop();
    selected = index;
    const moment = project.moments[index];
    stage.innerHTML = architectureScenes[id](index);
    $('.readout strong').textContent = moment.title;
    $('.readout p').textContent = moment.text;
    buttons.forEach((button,i) => button.setAttribute('aria-pressed', String(i === index)));
    if (!paused) {
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const previous = index ? document.createElement('div') : null;
        if (previous) previous.innerHTML = architectureScenes[id](index-1);
        animateScene(previous);
      }
      clock = animate(progress, [{transform:'scaleX(0)'},{transform:'scaleX(1)'}], duration, 0, 'linear');
      clock.onfinish = () => {
        if (!disposed) show((selected+1) % project.moments.length);
      };
    }
    syncPlayback();
  }

  project.moments.forEach(({title,text},i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.onclick = () => {
      paused = true;
      show(i);
    };
    buttons.push(button);
    $('.moments').append(button);
    const li = document.createElement('li');
    li.textContent = title+'. '+text;
    $('ol').append(li);
  });
  toggle.onclick = () => {
    paused = !paused;
    if (!paused && !clock) show(selected);
    else syncPlayback();
  };
  document.addEventListener('visibilitychange',syncPlayback);
  show(0);
  return () => {
    disposed = true;
    stop();
    document.removeEventListener('visibilitychange',syncPlayback);
  };
}
