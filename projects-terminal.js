(() => {
  const projects = new Map([
    ['observability', ['Production observability', 'Grafana · Cloud Logging · PM2 · Nginx', 'Centralised logs from 19 production servers across 9 brands into per-brand dashboards.']],
    ['postgres-mcp', ['Postgres MCP server', 'PostgreSQL · Model Context Protocol', 'Gave developers read-only AI access to 12 databases using per-user tokens and read-only roles.']],
    ['astro-previews', ['Content preview environments', 'Astro · Cloudflare Workers', 'Deployed live content previews for five Astro websites.']]
  ]);
  const output = document.querySelector('#project-output');
  const input = document.querySelector('#project-input');
  const history = [];
  let cursor = 0;
  let draft = '';

  function execute(raw) {
    const command = raw.trim();
    if (!command) return;
    const [verb, ...args] = command.toLowerCase().split(/\s+/);
    if (['clear', 'cls'].includes(verb) && !args.length) {
      output.replaceChildren();
      return;
    }
    let reply;
    if (verb === 'cat') {
      const project = projects.get(args.join(' ').replace(/\.json$/, ''));
      reply = project ? [project[0], project[1], '', project[2]].join('\n') : 'Use cat <project>. Type ls for project names.';
    } else {
      const responses = new Map([
        ['list', [...projects].map(([id, info]) => id + '  —  ' + info[0]).join('\n')],
        ['ls', [...projects.keys()].join('\n')],
        ['pwd', '/portfolio/projects'],
        ['whoami', 'Ahmed Saiyed · DevOps Engineer'],
        ['help', 'ls / list      Project names / details\ncat <project>  Read a project\npwd / whoami   Folder / profile\ncontact        Email\nclear / cls    Clear screen\nhelp / ?       This guide'],
        ['contact', 'Ahmed Saiyed · ahmed.saiyed05@gmail.com']
      ]);
      reply = responses.get(command === '?' ? 'help' : command.toLowerCase()) ?? 'Unknown command. Type help for available commands.';
    }
    const entry = document.createElement('section');
    const prompt = document.createElement('p');
    prompt.className = 'entered';
    prompt.textContent = '$ ' + command;
    const result = document.createElement('p');
    result.textContent = reply;
    entry.append(prompt, result);
    output.append(entry);
    if (output.children.length > 50) output.firstElementChild.remove();
    if (output.children.length > 1) output.scrollTop = output.scrollHeight;
  }

  document.querySelector('#project-command').addEventListener('submit', event => {
    event.preventDefault();
    const command = input.value.trim();
    if (!command) return;
    history.push(command);
    if (history.length > 50) history.shift();
    cursor = history.length;
    draft = '';
    execute(command);
    input.value = '';
    input.focus();
  });
  input.addEventListener('keydown', event => {
    if (!history.length || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (cursor === history.length) draft = input.value;
    cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[cursor] ?? draft;
  });
  for (const id of projects.keys()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = id;
    button.addEventListener('click', () => execute('cat ' + id));
    document.querySelector('#project-shortcuts').append(button);
  }
  execute('cat observability');
})();
