# Final architecture (F-01)

```mermaid
flowchart LR
  dev["Developer"] -->|pull request| repo["GitHub repo"]

  subgraph ci["GitHub Actions"]
    tests["Unit tests"]
    scans["Gitleaks, Semgrep, Trivy"]
    build["Build images"]
    imgscan["Trivy image scan"]
  end
  repo --> tests --> build
  repo --> scans --> build
  build --> ghcr["GHCR registry"] --> imgscan

  repo -->|clone| mint["Mint host: builds images, runs kubectl"]
  user["Browser"] -->|30090| fe
  admin["Team"] -->|30091| graf

  subgraph k8s["Kubernetes: k8s-control and k8s-worker1, Calico"]
    subgraph paylite["namespace paylite: default deny, Pod Security restricted"]
      fe["frontend: nginx"] -->|3000| be["backend: Express"] -->|5432| db[("PostgreSQL, 1 Gi volume")]
      sec["Secrets"] -.-> be
      sec -.-> db
    end
    subgraph monitoring["namespace monitoring: default deny"]
      prom["Promtail: masks sensitive data"] -->|3100| loki[("Loki: logs and alert rules")]
      graf["Grafana: dashboard and alerts"] -->|3100| loki
    end
    paylite -.->|container logs on the node| prom
  end
  mint -->|loads images, applies manifests| k8s
```

- **Deployment is manual.** The cluster runs images built on the Mint host, not those in the registry.
- **Blocking checks:** failed tests and Gitleaks. Semgrep and Trivy only report for now.
- **DAST (ZAP) is not set up yet.** It will target port 30090.
- Arrows between pods are the only connections allowed, plus DNS and, for the backend, public web
  addresses on ports 80 and 443 (the "links" feature).
