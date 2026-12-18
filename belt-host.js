// Keep DOM work here. The same drawing code runs on the page if a worker is unavailable.
(() => {
  let canvas = document.getElementById('belt');
  const root = document.documentElement;
  const source = document.currentScript.dataset.renderer;
  let worker;
  let dispatch;
  let visible = true;

  function settings() {
    const styles = getComputedStyle(root);
    const colors = {};
    for (const key of ['bg','fg','muted','line','chip','ok']) {
      colors[key] = styles.getPropertyValue('--' + key).trim();
    }
    const light = root.dataset.theme === 'light';
    colors.bad = light ? '#dc2626' : '#f87171';
    colors.laser = light ? '#0891b2' : '#22d3ee';
    colors.warn = light ? '#d97706' : '#fbbf24';
    return {colors, width:canvas.clientWidth, height:canvas.clientHeight,
      dpr:Math.min(devicePixelRatio,2), reduce:root.dataset.motion === 'reduced'};
  }

  function visibility() {
    dispatch({visible:visible && !document.hidden});
  }

  function connect() {
    const resize = new ResizeObserver(() => dispatch({settings:settings()}));
    resize.observe(canvas);
    new MutationObserver(() => dispatch({settings:settings()}))
      .observe(root,{attributes:true,attributeFilter:['data-theme']});
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visibility();
    }).observe(canvas);
    document.addEventListener('visibilitychange',visibility);
    for (const [name,color] of Object.entries({
      docker:'#2496ED',githubactions:'#2088FF',trivy:'#5B8CFF',terraform:'#844FBA',nginx:'#009639'
    })) {
      const image = new Image();
      image.onload = () => {
        const tile = document.createElement('canvas');
        tile.width = tile.height = 64;
        const ctx = tile.getContext('2d');
        ctx.drawImage(image,0,0,64,64);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = color;
        ctx.fillRect(0,0,64,64);
        if (worker) {
          createImageBitmap(tile).then(bitmap => dispatch({name,bitmap},[bitmap]));
        } else dispatch({name,bitmap:tile});
      };
      image.src = 'assets/icons/' + name + '.svg';
    }
  }

  function fallback() {
    if (worker) {
      worker.terminate();
      worker = null;
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas = replacement;
    }
    const script = document.createElement('script');
    script.onload = () => {
      dispatch = createConveyor(canvas,settings());
      connect();
    };
    script.src = source;
    document.head.append(script);
  }

  if (!canvas.transferControlToOffscreen || !window.Worker || !window.createImageBitmap) {
    fallback();
    return;
  }
  try {
    worker = new Worker(source);
    worker.onerror = fallback;
    worker.onmessage = () => {
      worker.onerror = null;
      connect();
    };
    dispatch = (message, transfer) => worker.postMessage(message,transfer);
    const surface = canvas.transferControlToOffscreen();
    dispatch({surface,settings:settings()},[surface]);
  } catch {
    fallback();
  }
})();
