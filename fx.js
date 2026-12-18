// fx.js — CI/CD conveyor belt cover, brand logos on skill chips, animated footer wordmark.
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = root.getAttribute('data-motion') === 'reduced';

  /* ------------------------------------------------------------------
     1. Brand logos beside skills (local Simple Icons SVGs, CC0)
     ------------------------------------------------------------------ */
  var ICONS = {
    'AWS': ['amazonaws', '#FF9900'], 'GCP': ['googlecloud', '#4285F4'], 'Cloud Run': ['googlecloud', '#4285F4'],
    'Hetzner': ['hetzner', '#D50C2D'], 'DigitalOcean': ['digitalocean', '#0080FF'], 'Cloudflare': ['cloudflare', '#F38020'],
    'Cloudflare Workers': ['cloudflare', '#F38020'], 'Vercel': ['vercel', null], 'Render': ['render', '#46E3B7'],
    'Railway': ['railway', null], 'GitHub Actions': ['githubactions', '#2088FF'], 'GitLab CI': ['gitlab', '#FC6D26'],
    'Jenkins': ['jenkins', '#D24939'], 'Terraform': ['terraform', '#844FBA'], 'Ansible': ['ansible', '#EE0000'],
    'Docker': ['docker', '#2496ED'], 'PM2': ['pm2', null], 'IAM': ['amazoniam', '#DD344C'],
    'GuardDuty': ['amazonaws', '#FF9900'], 'CloudTrail': ['amazonaws', '#FF9900'], 'KMS': ['amazonaws', '#FF9900'],
    'Inspector': ['amazonaws', '#FF9900'], 'Trivy': ['trivy', '#5B8CFF'], 'Snyk': ['snyk', null],
    'SonarQube': ['sonarqube', '#4E9BCD'], 'Linux': ['linux', '#FCC624'], 'Nginx': ['nginx', '#009639'],
    'Apache': ['apache', '#D22128'], 'IIS': ['microsoft', null], 'Route 53': ['amazonroute53', '#8C4FFF'],
    'Bash': ['gnubash', '#4EAA25'], 'Python': ['python', '#3776AB'], 'Node.js': ['nodedotjs', '#339933'],
    'Git': ['git', '#F05032'], 'n8n': ['n8n', '#EA4B71'], 'Zapier': ['zapier', '#FF4F00'],
    'AWS EC2': ['amazonec2', '#FF9900'], 'EC2': ['amazonec2', '#FF9900'],
    'Google Cloud Ops Agent': ['googlecloud', '#4285F4'], 'Uptime Kuma': ['uptimekuma', '#5CDD8B'],
    'ClickUp': ['clickup', '#7B68EE'], 'Next.js': ['nextdotjs', null]
  };
  const icons = [];
  function prepareIcons() {
    document.querySelectorAll('.chip').forEach(function (chip) {
      var hit = ICONS[chip.textContent.trim()];
      if (!hit) return;
      var i = document.createElement('span');
      i.className = 'ico';
      i.setAttribute('aria-hidden', 'true');
      icons.push([i, hit[0]]);
      if (hit[1]) i.style.setProperty('--c', hit[1]);
      chip.insertBefore(i, chip.firstChild);
      chip.classList.add('chip--logo');
    });
  }
  prepareIcons();
  function addIcons() {
    for (const [icon, name] of icons) {
      icon.style.setProperty('--src', 'url("assets/icons/' + name + '.svg")');
    }
  }
  const stack = document.getElementById('stack');
  if (stack && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      addIcons();
    }, {rootMargin:'400px'});
    observer.observe(stack);
  } else addIcons();



  /* ------------------------------------------------------------------
     3. Footer wordmark: light that follows the cursor, wanders when idle
     ------------------------------------------------------------------ */
  var wm = document.querySelector('.wordmark');
  var spot = document.getElementById('wmSpot');
  if (wm && spot) {
    var tx = 300, ty = 120, cx = 300, cy = 120, idle = true, t0 = performance.now(), wmVisible = false, wraf = 0;
    function toSvg(e) {
      var r = wm.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 1000;
      ty = ((e.clientY - r.top) / r.height) * 220;
    }
    wm.addEventListener('pointermove', function (e) { idle = false; toSvg(e); });
    wm.addEventListener('pointerleave', function () { idle = true; });
    function loop(t) {
      wraf = 0;
      if (!wmVisible) return;
      if (idle) {
        var s = (t - t0) / 1000;
        tx = 500 + Math.sin(s * 0.55) * 420;
        ty = 120 + Math.sin(s * 1.1) * 50;
      }
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      spot.setAttribute('cx', cx.toFixed(1)); spot.setAttribute('cy', cy.toFixed(1));
      wraf = requestAnimationFrame(loop);
    }
    if (reduce) { spot.setAttribute('cx', 500); spot.setAttribute('cy', 120); }
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        wmVisible = es[0].isIntersecting;
        if (wmVisible && !wraf) wraf = requestAnimationFrame(loop);
      }).observe(wm);
    }
  }
})();
