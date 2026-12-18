const experienceProjects = {
  "branch-previews": {
    "title": "Care and Patient preview environments",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Repository walkthrough · manual deployment",
    "summary": "One shared host runs named previews. Each normally has two Next.js apps, Postgres 17 and Redis 7. The script can optionally use an external database.",
    "moments": [
      {
        "title": "Reserve a preview",
        "text": "A manual Actions run sends the chosen branches over SSH. The deployment lock serialises builds. The script checks slots and disk, then reserves two ports."
      },
      {
        "title": "Prepare the data",
        "text": "The host creates preview secrets and a sandbox webhook. Compose starts Postgres and Redis. First deployment restores the weekly development dump."
      },
      {
        "title": "Build Care",
        "text": "Drizzle applies Care migrations before Docker builds and starts the Care image."
      },
      {
        "title": "Build Patient",
        "text": "Patient reads the migrated schema, then builds and starts. Both running apps use the same Compose database."
      },
      {
        "title": "Publish two URLs",
        "text": "Nginx tests and reloads two hostname-to-port mappings. The workflow reports ready only when it has both URLs."
      },
      {
        "title": "Serve the portals",
        "text": "The Care and Patient hostnames reach separate localhost ports. Each portal connects to the shared preview database through Drizzle."
      },
      {
        "title": "Remove the preview",
        "text": "A separate manual teardown takes the lock, removes containers, volume, images and routes, and frees the slot. The shared host remains available."
      }
    ]
  },
  "nextjs-hosting": {
    "title": "Serving requests and background jobs",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Runtime topology",
    "summary": "Nginx terminates the origin connection. PM2 supervises the Next.js app and separate worker processes on the Linux host.",
    "moments": [
      {
        "title": "Serve a request",
        "text": "Cloudflare proxies the TLS request to Nginx, which forwards it to the localhost Next.js port."
      },
      {
        "title": "Process jobs",
        "text": "Separate PM2 processes handle background jobs through BullMQ and Redis."
      },
      {
        "title": "Restart the app",
        "text": "The manual deployment pulls code, installs dependencies, migrates and builds before restarting PM2."
      }
    ]
  },
  "ec2-recovery": {
    "title": "Copying an EBS snapshot across regions",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Illustrative migration · based on the Experience entry",
    "summary": "The recorded experience describes snapshotting and copying EBS volumes during the outage. Replacement-instance provisioning and traffic cutover are unverified.",
    "moments": [
      {
        "title": "Capture the volume",
        "text": "Represent the source volume as a point-in-time EBS snapshot."
      },
      {
        "title": "Copy across regions",
        "text": "The recovery artifact crosses the region boundary so a copy exists in the destination region."
      }
    ]
  },
  "cloud-run": {
    "title": "Care and Patient on Cloud Run",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Proof of concept · recorded outcome",
    "summary": "Cloud Build produced the images and Artifact Registry stored them. The Patient service worked. A worker database connection in Care remained unresolved.",
    "moments": [
      {
        "title": "Publish images",
        "text": "Cloud Build builds the portal images and pushes them to Artifact Registry."
      },
      {
        "title": "Split services",
        "text": "Each portal image is deployed as a separate Cloud Run service."
      },
      {
        "title": "Compare outcomes",
        "text": "Patient reaches Cloud SQL through the managed connector. The Care worker connection remains broken."
      },
      {
        "title": "Idle Patient",
        "text": "The Patient service can scale to zero when idle. Another approach replaced this proof of concept."
      }
    ]
  },
  "coolify": {
    "title": "Self-hosting behind Traefik",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Recorded hosting topology",
    "summary": "The reference documents Coolify on Google Cloud hosting Grafana, Grafana MCP and Uptime Kuma. Provider-specific savings are outside that record.",
    "moments": [
      {
        "title": "Deploy containers",
        "text": "Coolify turns a repository or Compose definition into container services."
      },
      {
        "title": "Start services",
        "text": "Monitoring, MCP and uptime checks run as separate workloads."
      },
      {
        "title": "Route traffic",
        "text": "Traefik fronts the containers and directs incoming traffic to the selected service."
      }
    ]
  },
  "n8n": {
    "title": "Connecting services with n8n",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Illustrative workflow",
    "summary": "The project records identify an n8n host. The individual workflows and integrations were unavailable, so this scene uses a generic example.",
    "moments": [
      {
        "title": "Receive an event",
        "text": "In this example an incoming event starts an n8n workflow."
      },
      {
        "title": "Call an integration",
        "text": "A workflow node passes the event data to an external API."
      },
      {
        "title": "Deliver a result",
        "text": "The example finishes by sending a notification."
      }
    ]
  },
  "github-actions": {
    "title": "Deploying the portals over SSH",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Repository walkthrough · portal deployment",
    "summary": "The manual portal workflow is one of several pipelines. Other repositories have pull-request checks, scheduled rebuilds and content sync.",
    "moments": [
      {
        "title": "Pull and install",
        "text": "A manual job connects over SSH. The host pulls main and installs dependencies with pnpm."
      },
      {
        "title": "Migrate and build",
        "text": "The deployment runs database migrations before compiling the application."
      },
      {
        "title": "Restart processes",
        "text": "PM2 restarts the ecosystem configuration to run the new build."
      }
    ]
  },
  "alerting": {
    "title": "Routing infrastructure alerts",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Alert routing · separate uptime checks",
    "summary": "The Cloud Run webhook routes notifications to ClickUp channels through SMTP. Uptime Kuma separately monitors availability.",
    "moments": [
      {
        "title": "Check signals",
        "text": "Cloud Monitoring evaluates agent telemetry against alert policies. Uptime Kuma checks its separate set of 80 monitors."
      },
      {
        "title": "Classify an alert",
        "text": "A policy notification reaches the Cloud Run webhook. It selects a destination for the affected service."
      },
      {
        "title": "Send to ClickUp",
        "text": "The webhook uses SMTP to post to the appropriate production, development or service-health channel."
      },
      {
        "title": "Route service health",
        "text": "A service-health notification goes to its own channel."
      }
    ]
  },
  "brand-logs": {
    "title": "From three log streams to brand dashboards",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Observability topology · 19 servers / 9 brands",
    "summary": "PM2, Nginx and one-minute process snapshots feed separate labelled pipelines. Grafana uses read-only access to Cloud Logging and Cloud Monitoring.",
    "moments": [
      {
        "title": "Collect three streams",
        "text": "The agent reads the log files and periodic process snapshots, attaching labels to distinguish the streams."
      },
      {
        "title": "Ship the logs",
        "text": "Separate agent pipelines forward records to Cloud Logging."
      },
      {
        "title": "Read by brand",
        "text": "Generated per-brand dashboards query the cloud data with a read-only service account."
      },
      {
        "title": "Query through MCP",
        "text": "A gateway also exposes read-only Grafana access to AI clients."
      }
    ]
  },
  "ops-agent-cost": {
    "title": "Trimming monitoring spend across 39 VMs",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Configuration change · monthly cost comparison",
    "summary": "Recorded monitoring and logging spend dropped from about $1,540 to $250 per month. Memory and disk percentages stayed available for alerts.",
    "moments": [
      {
        "title": "Save the configuration",
        "text": "The rollout backs up the current agent config before changing the metrics collected."
      },
      {
        "title": "Filter metrics",
        "text": "High-volume metrics such as process metrics are excluded. Alert-critical percentages remain."
      },
      {
        "title": "Verify collection",
        "text": "Restart the agent and verify the collector. A failed check restores the saved configuration."
      },
      {
        "title": "Compare spend",
        "text": "The recorded daily total moved from about $51.30 to $8.50 across the fleet."
      }
    ]
  },
  "postgres-mcp": {
    "title": "Read-only AI access to Postgres",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Access-control topology · 12 databases",
    "summary": "Per-user bearer tokens are stored as hashes and scoped to named databases. The SQL parser and the database role independently enforce read-only access.",
    "moments": [
      {
        "title": "Authenticate",
        "text": "The client connects over HTTPS through Cloudflare and Nginx. The container validates the bearer token and database scope."
      },
      {
        "title": "Read data",
        "text": "An allowed SELECT or EXPLAIN runs in a read-only transaction with bounded results and a 30-second timeout."
      },
      {
        "title": "Reject a write",
        "text": "A write or locking query stops at the guard. Calls are audited."
      }
    ]
  },
  "visitor-ip": {
    "title": "Preserving the visitor IP",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Request path · verified rollout on 44 servers",
    "summary": "Nginx accepts the visitor header only from trusted Cloudflare ranges. Rollout included backups, a config test, reload and health and log comparisons.",
    "moments": [
      {
        "title": "Attach the address",
        "text": "Cloudflare forwards the request with the CF-Connecting-IP header."
      },
      {
        "title": "Validate the proxy",
        "text": "Nginx checks the connecting proxy against trusted Cloudflare ranges before using its header."
      },
      {
        "title": "Record visitor IP",
        "text": "The restored address reaches access logs and the application. The rollout covered 31 production and 13 development servers."
      }
    ]
  },
  "php-fpm": {
    "title": "Restoring capacity during a scanner burst",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Incident replay · before and after",
    "summary": "Scanner traffic exhausted PHP-FPM workers. The response combined Nginx controls, fail2ban and tuning based on measured worker memory.",
    "moments": [
      {
        "title": "Saturate the pool",
        "text": "Scanner requests consume the PHP-FPM pool. Legitimate requests fail to get a worker."
      },
      {
        "title": "Filter traffic",
        "text": "Nginx limits requests and blocks targeted paths. Fail2ban handles repeat offenders."
      },
      {
        "title": "Resize and recover",
        "text": "Memory rises from 8 to 12 GB. Measured worker memory informs a pool limit of 65 instead of 100. Legitimate requests can complete."
      }
    ]
  },
  "timing-probes": {
    "title": "Comparing public and origin timings",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Parallel measurements · 21 servers",
    "summary": "A systemd timer measures DNS, TCP, TLS and time to first byte. Paired public and local measurements distinguish network-path delays from application delays.",
    "moments": [
      {
        "title": "Probe both paths",
        "text": "The same runner times the public URL and the local Nginx route in parallel where configured."
      },
      {
        "title": "Compare responses",
        "text": "Illustrative result: a slow public path with a fast local path points toward the edge or network."
      },
      {
        "title": "Check the origin",
        "text": "If both paths slow down, investigate the application or database. Results are written locally and to Cloud Logging."
      }
    ]
  },
  "astro-previews": {
    "title": "Rendering a content preview at the edge",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Request path · five Astro sites",
    "summary": "Site code and preview content live on separate branches. A Worker reads current content when someone opens the preview.",
    "moments": [
      {
        "title": "Save an edit",
        "text": "The editor commits content to the content branch independently of site code."
      },
      {
        "title": "Open the preview",
        "text": "A visitor requests the preview. The Worker retrieves the requested content through the GitHub API."
      },
      {
        "title": "Render content",
        "text": "The Worker parses frontmatter, validates the article schema and renders the preview."
      }
    ]
  },
  "billing": {
    "title": "Attributing shared cloud spend to brands",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Reporting model · about $17–20K monthly spend",
    "summary": "All brands share one cloud project. Resource names provide the mapping needed to attribute costs and identify waste.",
    "moments": [
      {
        "title": "Group charges",
        "text": "BigQuery groups billing export rows by service and resource name."
      },
      {
        "title": "Attribute costs",
        "text": "Resource names map each group to its brand within the shared project."
      },
      {
        "title": "Report findings",
        "text": "The grouped costs feed a workbook and a separate list of waste to investigate."
      }
    ]
  },
  "disk-leak": {
    "title": "Tracing disk growth to browser profiles",
    "role": "EnactOn Technologies · DevOps Engineer",
    "kind": "Incident investigation · recorded cause",
    "summary": "PDF generation left behind sandboxed Chromium profiles. Ahmed traced the leak. A developer wrote the fix and tested it in development.",
    "moments": [
      {
        "title": "Create a profile",
        "text": "A PDF request starts a sandboxed Chromium session and creates a temporary browser profile."
      },
      {
        "title": "Accumulate folders",
        "text": "Profile cleanup fails. Repeated requests leave more folders on disk and usage grows until an alert fires."
      },
      {
        "title": "Establish cause",
        "text": "Compare the incident window to baseline, inspect the accumulated profiles and document the evidence."
      }
    ]
  },
  "aws-hosting": {
    "title": "Serving workloads on AWS",
    "role": "Cybersecurity Umbrella · Cloud Operations Associate",
    "kind": "Illustrative hosting topology · experience summary",
    "summary": "The role covered .NET APIs, WordPress and SOC dashboards on EC2 using IIS and Nginx. The reference does not establish a specific workload-to-server mapping.",
    "moments": [
      {
        "title": "Two web servers",
        "text": "IIS and Nginx represent the web-serving options used in the role."
      },
      {
        "title": "Host workloads",
        "text": "EC2 provides the hosting layer shown in this illustrative topology."
      }
    ]
  },
  "terraform": {
    "title": "Provisioning repeatable environments",
    "role": "Cybersecurity Umbrella · Cloud Operations Associate",
    "kind": "Illustrative provisioning model · experience summary",
    "summary": "Terraform configuration describes infrastructure so environments can be provisioned consistently.",
    "moments": [
      {
        "title": "Describe infrastructure",
        "text": "The configuration defines infrastructure for Terraform to provision."
      },
      {
        "title": "Reuse the definition",
        "text": "The two destinations illustrate repeatable environments from a common definition."
      }
    ]
  },
  "release-pipelines": {
    "title": "Two routes to automated delivery",
    "role": "Cybersecurity Umbrella · Cloud Operations Associate",
    "kind": "Illustrative delivery model · experience summary",
    "summary": "The role used both Jenkins and GitHub Actions. They are shown as alternative pipeline tools.",
    "moments": [
      {
        "title": "Jenkins pipeline",
        "text": "One example follows a change through Jenkins to a release."
      },
      {
        "title": "Actions pipeline",
        "text": "The alternative follows the GitHub Actions path to the same release outcome."
      }
    ]
  },
  "aws-security": {
    "title": "Security controls around AWS workloads",
    "role": "Cybersecurity Umbrella · Cloud Operations Associate",
    "kind": "Illustrative control map · experience summary",
    "summary": "VPC, IAM and GuardDuty address different concerns around the AWS environment. Each connection represents a control or observation.",
    "moments": [
      {
        "title": "Network and identity",
        "text": "Network controls and permissions apply independently around the workloads."
      },
      {
        "title": "Threat detection",
        "text": "GuardDuty provides threat detection for the environment."
      }
    ]
  },
  "aws-design": {
    "title": "Designing and hardening AWS environments",
    "role": "Cybersecurity Umbrella · Cloud Security Intern",
    "kind": "Illustrative design review · experience summary",
    "summary": "This role included AWS solution design and security hardening. The available entry gives the scope of the work at environment level.",
    "moments": [
      {
        "title": "Design the environment",
        "text": "The AWS design defines the scope of the environment."
      },
      {
        "title": "Apply hardening",
        "text": "Review the environment against the intended security controls."
      }
    ]
  },
  "assessment": {
    "title": "Reviewing systems and permissions",
    "role": "Cybersecurity Umbrella · Cloud Security Intern",
    "kind": "Illustrative assessment map · experience summary",
    "summary": "The internship included security testing and IAM governance across more than ten systems.",
    "moments": [
      {
        "title": "Review the estate",
        "text": "System security and IAM permissions form two distinct review areas."
      },
      {
        "title": "Collect findings",
        "text": "Combine observations from both reviews into findings for the affected systems."
      }
    ]
  }
};
