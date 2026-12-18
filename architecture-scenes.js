// All scene markup comes from the fixed portfolio scenarios below.
const architectureScenes = (() => {
  const panel = (title, body) => `<section class="instrument"><h3>${title}</h3>${body}</section>`;
  const row = (label, value, tone = '') => `<div class="reading"><span>${label}</span><strong class="${tone}">${value}</strong></div>`;
  const metric = (value, unit) => `<div class="metric">${value}<small>${unit}</small></div>`;
  const bar = (label, value, width, tone = '') => `<div class="measure">${row(label,value)}<div class="scale"><i data-width="${width}" class="${tone}" style="width:${width}%"></i></div></div>`;
  const code = lines => '<div class="console">' + lines.map(line => '<div>'+line+'</div>').join('') + '</div>';
  const cells = (total, filled, tone = '') => '<div aria-hidden="true" class="cells">' + Array.from({length:total},(_,i) => `<i style="--i:${i}" class="${i<filled?'filled '+tone:''}"></i>`).join('')+'</div>';
  const table = (head, rows) => '<table><thead><tr>'+head.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const badge = (text, tone='good') => `<span class="tag ${tone}">${text}</span>`;
  const tree = lines => '<pre class="tree">'+lines.map(line=>'<span>'+line+'</span>').join('\n')+'</pre>';
  const compare = (left,right) => '<div class="split">'+left+right+'</div>';
  const service = (name, state) => row(name, state, state==='online'?'good':'');
  return {
    'ops-agent-cost'(s) {
      return compare(panel('Monitoring + logging',metric(s===3?'~$250':'~$1,540','per month')+
        bar('Before','~$1,540',100,'neutral')+bar('After',s===3?'~$250':'Awaiting comparison',s===3?16.23:0)),
        panel('Ops Agent · 39 VMs',row('Process metrics',s?'Excluded':'Collecting',s?'changed':'')+
        row('Memory percentage','Collecting','good')+row('Disk percentage','Collecting','good')+
        row('Collector',['Config backed up','Filter applied','Restart checked','Verified'][s])))+
        panel('Fleet footprint','<div class="fleet">'+cells(39,39)+'</div>'+row('Monitored VMs','39 throughout'));
    },
    'branch-previews'(s) {
      const present=s<6;
      const resources=[['Postgres 17 + Redis 7',1],['Care Portal',2],['Patient Portal',3]];
      return compare(panel('Shared preview host',badge('Host online')+row('Named slot',present?'Reserved':'Released')+
        '<div class="namespace">'+(present?resources.filter(([,n])=>s>=n).map(([name])=>service(name,'online')).join(''):'')+
        (s===0?'Ports reserved · namespace empty':s===6?'Slot empty · ready for another preview':'')+'</div>'),
        panel('Nginx · hostname map',s>=4&&present?table(['Host alias','Target'],[['preview-care','Care port'],['preview-patient','Patient port']]):code([s===6?'Routes removed':'No routes registered'])))+
        panel('Environment state',code([['Lock acquired · two ports reserved'],['Postgres restored from development dump'],['Care migrations applied · image started'],['Patient schema read · image started'],['Config test passed · two URLs published'],['Both apps use the preview database'],['Containers and volume removed · shared host running']][s]));
    },
    'php-fpm'(s) {
      return compare(panel('PHP-FPM worker pool',metric(s===2?'65':'100','configured worker limit')+
        cells(24,s===2?10:24,s===2?'':'danger')+row('Illustrative occupancy',s===2?'Capacity available':'Pool saturated',s===2?'good':'bad')),
        panel('Incident controls',row('Nginx rate limit',s?'10 req/s · burst 20':'Before mitigation')+
        row('Repeat offenders',s?'fail2ban active':'Reaching origin')+row('VM memory',s===2?'12 GB':'8 GB')+
        row('Visitor response',s===2?'Served':'Capacity exhausted',s===2?'good':'bad')));
    },
    'timing-probes'(s) {
      const publicTime=[58,166,166][s], localTime=[45,36,148][s];
      return panel('Paired probe · illustrative timings',bar('Public · via Cloudflare',publicTime+' ms',publicTime/2,'blue')+
        bar('Local · via Nginx',localTime+' ms',localTime/2)+row('Interpretation',['Compare both paths','Investigate edge or network','Investigate application or database'][s]))+
        panel('Recorded measurements',code(['DNS lookup   /   TCP connect   /   TLS handshake   /   first byte']));
    },
    'billing'(s) {
      const rows=s===0?[['shop-a-web','Compute','$60'],['shop-b-db','Database','$35'],['shop-a-disk','Storage','$5']]:
        s===1?[['shop-a-web','Brand A','$60'],['shop-a-disk','Brand A','$5'],['shop-b-db','Brand B','$35']]:
        [['Brand A','Compute + storage','$65'],['Brand B','Database','$35']];
      return panel(['BigQuery · sample export','Resource-name mapping','Per-brand workbook'][s],table([['Resource group','Service','Example charge'],['Resource group','Mapped brand','Example charge'],['Brand','Services','Example subtotal']][s],rows))+
        (s===2?panel('Share of illustrative $100 sample','<div class="allocation"><div class="donut" aria-hidden="true"></div><div>'+row('Brand A','$65')+row('Brand B','$35')+'</div></div>'):'')+
        panel('Reporting scope',row('Actual monthly project spend','~$17–20K')+row('Illustrative sample total','$100'));
    },
    'disk-leak'(s) {
      const count=[1,5,5][s];
      return compare(panel('Temporary filesystem',tree(['/tmp/',...Array.from({length:count},(_,i)=>(i===count-1?'└─ ':'├─ ')+'browser-profile-0'+(i+1)+'/')])+badge('Illustrative folder names','')),
        panel('Disk usage · illustrative trend','<div class="trend" aria-hidden="true">'+[18,18,19,28,39,52,61,78,91].map((v,i)=>'<i style="height:'+((s||i<3)?v:0)+'%"></i>').join('')+'</div>'+
        row('PDF session','Finished')+row('Cleanup',s?'Profiles remain':'Profile created')+row('Investigation',s===2?'Cause documented':'Inspect disk usage')));
    },
    'cloud-run'(s) {
      return panel('Artifact Registry',row('Cloud Build','Care image + Patient image'))+compare(
        panel('Care service',metric(s===0?'Image':'Deployed','Care Portal')+row('Worker database',s>=2?'Connection failed':'Awaiting check',s>=2?'bad':'')),
        panel('Patient service',metric(['Image','Deployed','Serving','0'][s],s===3?'active instances':'Patient Portal')+
        row('Cloud SQL',s>=2?'Connector verified':'Awaiting check',s>=2?'good':'')));
    },
    'ec2-recovery'(s) {
      return compare(panel('Source region',row('EC2 volume','Snapshot captured')+cells(18,18)+badge('Point-in-time copy')),
        panel('Destination region',row('EBS snapshot',s?'Copy available':'Awaiting copy')+cells(18,s?18:0)+badge(s?'Snapshot available':'Empty destination',s?'good':'')));
    },
    'postgres-mcp'(s) {
      return compare(panel('Read-only SQL session',code([['> Open HTTPS session','> Validate bearer token'],['> SELECT …','  BEGIN READ ONLY','  Result returned'],['> Write requested','  SQL guard: rejected','  Database unchanged']][s])+
        badge(['Authenticated','Read permitted','Write denied'][s],s===2?'bad':'good')),
        panel('Access policy',row('Database scope','Per-user allowlist')+row('Database role','Read only')+row('Query timeout','30 seconds')+row('Audit entry',['Session opened','Read recorded','Denial recorded'][s])));
    },
    'visitor-ip'(s) {
      return panel('Request inspector',table(['Field','Observed value'],[['Connection peer','Cloudflare edge'],['CF-Connecting-IP','192.0.2.10 · example'],['Trusted proxy check',['Pending','Matched Cloudflare range','Matched Cloudflare range'][s]]]))+
        panel('Nginx access log',code([s===2?'remote_addr = 192.0.2.10   # visitor':'remote_addr = edge address'])+row('Rollout','31 production + 13 development'));
    },
    'astro-previews'(s) {
      return compare(panel('Content branch · sample edit',code(['article.md','− title: Release notes','+ title: Winter release'])+badge('Edit saved')),
        panel('Preview browser','<div class="browser-frame"><small>Content preview</small><h4>'+['Release notes','Loading revision…','Winter release'][s]+'</h4></div>'+
          row('Worker',['Awaiting request','Fetching GitHub content','Schema validated'][s])));
    },
    'brand-logs'(s) {
      return compare(panel('Log explorer · sample records',table(['Stream','Record'],[['pm2','Process output'],['nginx','Request completed'],['process','Minute snapshot']])+row('Cloud Logging',s?'Indexed':'Collecting')),
        panel('Grafana · brand dashboards',cells(9,s>=2?9:0)+row('Dashboard scope',s>=2?'9 brands':'Awaiting labelled streams')+
          row('Source coverage','19 production servers')+row('MCP access',s===3?'Read-only query':'Read only')));
    },
    'alerting'(s) {
      return compare(panel('Alert inbox',row('Cloud Monitoring',s?'Policy notification':'Evaluating metrics')+
        row('Webhook',s?'Classified':'Waiting')+table(['ClickUp channel','Delivery'],[['Production / development',s===2?'SMTP delivered':'—'],['Service health',s===3?'SMTP delivered':'—']])),
        panel('Independent uptime checks',metric('80','Uptime Kuma monitors')+row('Check type','Availability')));
    },
    'nextjs-hosting'(s) {
      return compare(panel('Linux host · process supervisor',table(['PM2 process','State'],[['Next.js',['Serving HTTP','Online','Restarted'][s]],['Background worker',s===1?'Processing a BullMQ job':'Online']])),
        panel(s===1?'Redis job queue':'Origin connection',s===1?code(['Job queued','Worker claims job','Job processed']):code(s===2?['Application build complete','PM2 reloads process configuration']:['TLS · Cloudflare edge','Origin certificate · Nginx','localhost · Next.js'])));
    },
    'coolify'(s) {
      return compare(panel('Coolify · Compose services',['Grafana','Grafana MCP','Uptime Kuma'].map(n=>service(n,s?'online':'defined')).join('')),
        panel('Traefik router',s===2?table(['Route target','Backend'],[['Dashboard','Grafana'],['MCP','Grafana MCP'],['Availability','Uptime Kuma']]):code([s?'Containers available':'Compose definition loaded','Router awaiting service selection'])));
    },
    'github-actions'(s) {
      const logs=[['SSH session opened','git pull origin main','pnpm install'],['pnpm db:migrate','pnpm build'],['pm2 restart ecosystem.config.cjs']];
      return panel('GitHub Actions · deployment log',code(logs.slice(0,s+1).flat().map(x=>'✓  '+x)))+
        panel('Linux host',row('Active operation',['Install dependencies','Compile application','Restart processes'][s]));
    },
    'n8n'(s) {
      return compare(panel('n8n execution · illustrative',table(['Node','Execution'],['Receive event','API request','Notify'].map((n,i)=>[n,i<=s?'Completed':'Queued']))),
        panel('Selected node output',code([['event received','payload: { item: "example" }'],['API response','{ status: "accepted" }'],['Notification delivered','item: example']][s])));
    },
    'aws-hosting'(s) {
      return panel('EC2 hosting inventory',compare(panel('Web servers',code(['IIS','Nginx'])),panel('Workload inventory',s?code(['.NET APIs','WordPress sites','SOC dashboards']):code(['Inventory view pending']))))+
        row('Hosting layer',s?'AWS EC2':'Web-server options');
    },
    'terraform'(s) {
      return panel('Terraform · illustrative resource plan',code(['+ compute resource','+ network configuration']))+
        compare(...['Environment A','Environment B'].map(n=>panel(n,row('Compute',s?'Provisioned':'Planned')+row('Network',s?'Configured':'Planned')+badge(s?'Matches definition':'Pending',s?'good':''))));
    },
    'release-pipelines'(s) {
      return compare(...['Jenkins','GitHub Actions'].map((name,i)=>panel(name,badge(i===s?'Selected run':'Idle',i===s?'good':'')+
        (i===s?code(i===0?['Build started','Stage checks passed','Release available']:['Job started','Checks completed','Release available']):row('Run history','Awaiting selection')))));
    },
    'aws-security'(s) {
      return panel('AWS environment', '<div class="boundary"><b>VPC · network boundary</b><div class="namespace">'+row('Workload','EC2')+row('Access policy','IAM permissions')+'</div></div>')+
        panel('GuardDuty',row('Detection coverage',s?'Monitoring environment':'Detection layer')+badge(s?'Observation active':'Configured',s?'good':''));
    },
    'aws-design'(s) {
      return compare(panel('Architecture review · illustrative',tree(['AWS environment','├─ Workloads','└─ Access boundaries'])),
        panel('Hardening review',table(['Review area','Status'],[['Environment scope','Identified'],['Security controls',s?'Reviewed':'In scope'],['Hardening decisions',s?'Recorded':'Pending review']])));
    },
    'assessment'(s) {
      return compare(panel('Assessment coverage',metric('10+','systems reviewed')+row('Technical review','System security')+row('Governance review','IAM permissions')),
        panel('Illustrative review register',table(['Area','Review state'],[['Systems',s?'Findings collated':'Reviewing'],['Permissions',s?'Findings collated':'Reviewing']])+badge(s?'Findings ready':'Review open')));
    }
  };
})();
