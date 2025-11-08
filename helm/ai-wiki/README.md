# AI-Wiki Helm Chart

This Helm chart deploys AI-Wiki, an AI-enabled wiki system with MCP (Model Context Protocol) integration and vector search capabilities, to a Kubernetes cluster.

## Features

- **Wiki.js** - Modern wiki platform with markdown support
- **PostgreSQL 18 + pgvector** - Database with vector similarity search
- **MCP Server** - AI integration via Model Context Protocol
- **Vector Search** - Semantic search with embeddings (OpenAI, Ollama, or Python)
- **Horizontal Pod Autoscaling** - Auto-scale MCP server based on load
- **Ingress Support** - TLS/SSL termination with cert-manager
- **Persistent Storage** - Configurable storage for data persistence

## Prerequisites

- Kubernetes 1.23+
- Helm 3.8+
- PV provisioner support in the underlying infrastructure
- (Optional) Ingress controller (e.g., nginx-ingress)
- (Optional) cert-manager for TLS certificates

## Installation

### Quick Start

```bash
# Add the repository (if published)
helm repo add ai-wiki https://yourusername.github.io/ai-wiki
helm repo update

# Install with default values
helm install my-wiki ai-wiki/ai-wiki

# Or install from local chart
helm install my-wiki ./helm/ai-wiki
```

### Custom Installation

```bash
# Install with custom values
helm install my-wiki ai-wiki/ai-wiki \
  --set postgresql.auth.password=mySecurePassword \
  --set wiki.admin.email=admin@example.com \
  --set wiki.ingress.enabled=true \
  --set wiki.ingress.hosts[0].host=wiki.example.com

# Install with values file
helm install my-wiki ai-wiki/ai-wiki -f my-values.yaml
```

## Configuration

### Global Parameters

| Parameter | Description | Default |
|-----------|-------------|---------|
| `global.storageClass` | Global storage class for PVCs | `""` |
| `global.imagePullSecrets` | Global Docker registry secret names | `[]` |

### PostgreSQL Configuration

| Parameter | Description | Default |
|-----------|-------------|---------|
| `postgresql.enabled` | Enable PostgreSQL | `true` |
| `postgresql.image.repository` | PostgreSQL image repository | `postgres` |
| `postgresql.image.tag` | PostgreSQL image tag | `18-alpine` |
| `postgresql.auth.username` | PostgreSQL username | `wikijs` |
| `postgresql.auth.password` | PostgreSQL password | `""` (auto-generated) |
| `postgresql.auth.database` | PostgreSQL database name | `wiki` |
| `postgresql.primary.persistence.enabled` | Enable persistence | `true` |
| `postgresql.primary.persistence.size` | PVC size | `10Gi` |
| `postgresql.primary.resources.requests.memory` | Memory request | `256Mi` |
| `postgresql.primary.resources.limits.memory` | Memory limit | `1Gi` |

### Wiki.js Configuration

| Parameter | Description | Default |
|-----------|-------------|---------|
| `wiki.enabled` | Enable Wiki.js | `true` |
| `wiki.image.repository` | Wiki.js image | `ghcr.io/requarks/wiki` |
| `wiki.image.tag` | Wiki.js version | `2` |
| `wiki.replicaCount` | Number of replicas | `1` |
| `wiki.admin.email` | Admin email | `admin@example.com` |
| `wiki.persistence.data.enabled` | Enable data persistence | `true` |
| `wiki.persistence.data.size` | Data PVC size | `5Gi` |
| `wiki.persistence.content.enabled` | Enable content persistence | `true` |
| `wiki.persistence.content.size` | Content PVC size | `20Gi` |
| `wiki.resources.requests.memory` | Memory request | `512Mi` |
| `wiki.resources.limits.memory` | Memory limit | `2Gi` |

### Wiki.js Ingress

| Parameter | Description | Default |
|-----------|-------------|---------|
| `wiki.ingress.enabled` | Enable Ingress | `false` |
| `wiki.ingress.className` | Ingress class name | `nginx` |
| `wiki.ingress.hosts[0].host` | Hostname | `wiki.example.com` |
| `wiki.ingress.tls[0].secretName` | TLS secret name | `wiki-tls` |

### MCP Server Configuration

| Parameter | Description | Default |
|-----------|-------------|---------|
| `mcp.enabled` | Enable MCP server | `true` |
| `mcp.image.repository` | MCP server image | `ghcr.io/yourusername/ai-wiki-mcp` |
| `mcp.image.tag` | MCP server version | `latest` |
| `mcp.replicaCount` | Number of replicas | `2` |
| `mcp.config.port` | MCP server port | `3001` |
| `mcp.config.auth.type` | Auth type (none/api_key/wiki_auth) | `none` |
| `mcp.resources.requests.memory` | Memory request | `256Mi` |
| `mcp.resources.limits.memory` | Memory limit | `1Gi` |

### Vector Search Configuration

| Parameter | Description | Default |
|-----------|-------------|---------|
| `mcp.vectorSearch.enabled` | Enable vector search | `true` |
| `mcp.vectorSearch.provider` | Provider (openai/ollama/python) | `ollama` |
| `mcp.vectorSearch.dimension` | Vector dimension | `768` |
| `mcp.vectorSearch.openai.apiKey` | OpenAI API key | `""` |
| `mcp.vectorSearch.openai.model` | OpenAI model | `text-embedding-3-small` |
| `mcp.vectorSearch.ollama.host` | Ollama host | `http://ollama:11434` |
| `mcp.vectorSearch.ollama.model` | Ollama model | `nomic-embed-text` |

### MCP Autoscaling

| Parameter | Description | Default |
|-----------|-------------|---------|
| `mcp.autoscaling.enabled` | Enable HPA | `false` |
| `mcp.autoscaling.minReplicas` | Minimum replicas | `2` |
| `mcp.autoscaling.maxReplicas` | Maximum replicas | `10` |
| `mcp.autoscaling.targetCPUUtilizationPercentage` | CPU target | `80` |

### MCP Ingress

| Parameter | Description | Default |
|-----------|-------------|---------|
| `mcp.ingress.enabled` | Enable Ingress | `false` |
| `mcp.ingress.className` | Ingress class name | `nginx` |
| `mcp.ingress.hosts[0].host` | Hostname | `mcp.example.com` |
| `mcp.ingress.tls[0].secretName` | TLS secret name | `mcp-tls` |

## Usage Examples

### Example 1: Basic Installation

```bash
helm install my-wiki ./helm/ai-wiki \
  --set postgresql.auth.password=SecurePassword123 \
  --set wiki.admin.email=admin@mycompany.com
```

### Example 2: With Ingress and TLS

```bash
helm install my-wiki ./helm/ai-wiki \
  --set postgresql.auth.password=SecurePassword123 \
  --set wiki.ingress.enabled=true \
  --set wiki.ingress.hosts[0].host=wiki.mycompany.com \
  --set wiki.ingress.tls[0].hosts[0]=wiki.mycompany.com \
  --set wiki.ingress.tls[0].secretName=wiki-tls \
  --set mcp.ingress.enabled=true \
  --set mcp.ingress.hosts[0].host=mcp.mycompany.com \
  --set mcp.ingress.tls[0].hosts[0]=mcp.mycompany.com \
  --set mcp.ingress.tls[0].secretName=mcp-tls
```

### Example 3: With OpenAI Embeddings

```bash
helm install my-wiki ./helm/ai-wiki \
  --set postgresql.auth.password=SecurePassword123 \
  --set mcp.vectorSearch.provider=openai \
  --set mcp.vectorSearch.openai.apiKey=sk-... \
  --set mcp.vectorSearch.dimension=1536
```

### Example 4: With Ollama (Local Embeddings)

```bash
helm install my-wiki ./helm/ai-wiki \
  --set postgresql.auth.password=SecurePassword123 \
  --set mcp.vectorSearch.provider=ollama \
  --set ollama.enabled=true \
  --set mcp.vectorSearch.dimension=768
```

### Example 5: Production Setup with HPA

```bash
helm install my-wiki ./helm/ai-wiki -f production-values.yaml
```

Where `production-values.yaml` contains:

```yaml
postgresql:
  auth:
    password: "VerySecureProductionPassword"
  primary:
    persistence:
      size: 50Gi
    resources:
      requests:
        memory: "1Gi"
        cpu: "1000m"
      limits:
        memory: "4Gi"
        cpu: "2000m"

wiki:
  replicaCount: 2
  persistence:
    data:
      size: 20Gi
    content:
      size: 100Gi
  resources:
    requests:
      memory: "1Gi"
      cpu: "1000m"
    limits:
      memory: "4Gi"
      cpu: "2000m"
  ingress:
    enabled: true
    className: "nginx"
    annotations:
      cert-manager.io/cluster-issuer: "letsencrypt-prod"
    hosts:
      - host: wiki.company.com
        paths:
          - path: /
            pathType: Prefix
    tls:
      - secretName: wiki-tls
        hosts:
          - wiki.company.com

mcp:
  replicaCount: 3
  autoscaling:
    enabled: true
    minReplicas: 3
    maxReplicas: 20
    targetCPUUtilizationPercentage: 70
  resources:
    requests:
      memory: "512Mi"
      cpu: "500m"
    limits:
      memory: "2Gi"
      cpu: "2000m"
  ingress:
    enabled: true
    className: "nginx"
    annotations:
      cert-manager.io/cluster-issuer: "letsencrypt-prod"
    hosts:
      - host: mcp.company.com
        paths:
          - path: /
            pathType: Prefix
    tls:
      - secretName: mcp-tls
        hosts:
          - mcp.company.com
```

## Upgrading

```bash
# Upgrade to a new version
helm upgrade my-wiki ./helm/ai-wiki

# Upgrade with new values
helm upgrade my-wiki ./helm/ai-wiki -f new-values.yaml

# Force upgrade
helm upgrade my-wiki ./helm/ai-wiki --force
```

## Uninstalling

```bash
# Uninstall the release
helm uninstall my-wiki

# Uninstall and delete PVCs (data will be lost!)
helm uninstall my-wiki
kubectl delete pvc -l app.kubernetes.io/instance=my-wiki
```

## Troubleshooting

### Pods not starting

```bash
# Check pod status
kubectl get pods -l app.kubernetes.io/instance=my-wiki

# View pod events
kubectl describe pod -l app.kubernetes.io/instance=my-wiki

# Check logs
kubectl logs -l app.kubernetes.io/instance=my-wiki --tail=100
```

### Database connection issues

```bash
# Test database connectivity
kubectl exec -it deployment/my-wiki-postgresql -- psql -U wikijs -d wiki -c "SELECT 1"

# Check database logs
kubectl logs deployment/my-wiki-postgresql
```

### Ingress not working

```bash
# Check ingress resource
kubectl get ingress

# Describe ingress
kubectl describe ingress my-wiki-wiki

# Check ingress controller logs
kubectl logs -n ingress-nginx -l app.kubernetes.io/name=ingress-nginx
```

### PVC issues

```bash
# Check PVC status
kubectl get pvc

# Describe PVC
kubectl describe pvc

# Check if storage class exists
kubectl get storageclass
```

## Security Considerations

1. **Change default passwords**: Always set custom passwords for PostgreSQL
2. **Use secrets**: For production, use existing secrets rather than values
3. **Enable TLS**: Use Ingress with TLS certificates
4. **Network policies**: Consider enabling network policies for pod isolation
5. **RBAC**: Review and customize RBAC rules as needed
6. **Pod security**: Review and adjust pod security contexts

## Performance Tuning

### PostgreSQL

- Adjust `shared_buffers` and `effective_cache_size` in `postgresql.primary.configuration`
- Increase `work_mem` for complex queries
- Tune `max_connections` based on expected load

### Wiki.js

- Increase replicas for high availability
- Adjust resource limits based on content size and traffic
- Enable caching in Wiki.js settings

### MCP Server

- Enable HPA for automatic scaling
- Adjust `minReplicas` and `maxReplicas` based on expected load
- Tune CPU/memory limits based on embedding provider

## Backup and Restore

### Database Backup

```bash
# Create a backup
kubectl exec -it deployment/my-wiki-postgresql -- pg_dump -U wikijs wiki > backup.sql

# Restore from backup
kubectl exec -i deployment/my-wiki-postgresql -- psql -U wikijs wiki < backup.sql
```

### PVC Backup

Consider using volume snapshots or tools like Velero for PVC backups.

## Monitoring

The chart supports Prometheus monitoring:

```yaml
monitoring:
  enabled: true
  serviceMonitor:
    enabled: true
    interval: 30s
```

## License

See [LICENSE](../../LICENSE) for details.

## Support

- Documentation: https://github.com/yourusername/ai-wiki
- Issues: https://github.com/yourusername/ai-wiki/issues
- Discussions: https://github.com/yourusername/ai-wiki/discussions
