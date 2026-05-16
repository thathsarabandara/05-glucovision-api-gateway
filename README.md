<div align="center">

# 🌐 GlucoVision API Gateway

**The single entry point, reverse proxy, and observability hub for the entire GlucoVision platform.**  
*Traefik routing · ForwardAuth · Rate limiting · Prometheus + Grafana · Distributed tracing*

[![Traefik](https://img.shields.io/badge/Traefik-v3-24A1C1?style=for-the-badge&logo=traefikproxy)](#)
[![Prometheus](https://img.shields.io/badge/Prometheus-Metrics-E6522C?style=for-the-badge&logo=prometheus)](#)
[![Grafana](https://img.shields.io/badge/Grafana-Dashboards-F46800?style=for-the-badge&logo=grafana)](#)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker)](#)
[![Status](https://img.shields.io/badge/Status-In%20Development-f59e0b?style=for-the-badge)](#)

</div>

---

## 📌 Purpose

GlucoVision API Gateway is the **unified entry point** for all client traffic — mobile app (03), web dashboard (04), and IoT devices (17, 18). Every request passes through Traefik before reaching any backend service, enabling centralised authentication forwarding, rate limiting, circuit breaking, and full-stack observability with Prometheus, Grafana, Loki, and OpenTelemetry.

> The gateway **merges routing and observability** because monitoring is inherently a gateway concern — you can't separate Prometheus scraping from what routes Traefik manages.

---

## 📁 Project Structure

```
05-glucovision-api-gateway/
├── src/
│   ├── api/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   │   ├── index.js
│   │   └── healthRoutes.js
│   ├── services/
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
└── package.json
```

> **Note:** This repository is in the initialisation phase. The gateway configuration will be scaffolded when Phase 1 development begins.

---

## ✨ Planned Features (by phase)

### Phase 1 — Core Routing *(Foundation)*
- [ ] Traefik reverse proxy with Docker label-based service discovery
- [ ] ForwardAuth middleware → `06-auth-service` JWT validation
- [ ] TLS termination (Let's Encrypt ACME)
- [ ] Master `docker-compose.yml` for full local dev environment

### Phase 2 — Protection
- [ ] Per-IP and per-user rate limiting (Redis counters)
- [ ] Circuit breaker for downstream service failures
- [ ] CORS middleware — allow only known origins
- [ ] WebSocket proxying for `13` alerts and `11` cooking guidance

### Phase 3 — Observability
- [ ] Prometheus scraping from all service `/metrics` endpoints
- [ ] Grafana dashboards (per-service RED metrics)
- [ ] Promtail + Loki log aggregation
- [ ] OpenTelemetry distributed tracing (Jaeger / Tempo)

### Phase 4 — Production
- [ ] Traefik HA mode (multiple instances)
- [ ] Kubernetes Traefik Ingress Controller (via `21`)
- [ ] PagerDuty/email alerts on error rate > 1%, p99 > 500ms

---

## 🚀 Getting Started

### Prerequisites

- Docker & Docker Compose
- Redis (for rate limit counters)
- A running `06-auth-service` instance (for ForwardAuth)

### Setup (once scaffolded)

```bash
# Start full platform locally
docker compose up --build

# Gateway available at
# http://localhost:80 (HTTP)
# https://localhost:443 (HTTPS)

# Traefik dashboard (dev only)
# http://localhost:8080/dashboard/
```

### Observability Stack

```bash
# Prometheus: http://localhost:9090
# Grafana:    http://localhost:3000
# Jaeger:     http://localhost:16686
```

---

## 🏗️ Planned Tech Stack

| Layer | Technology |
|---|---|
| Reverse Proxy | Traefik v3 |
| Auth Middleware | Traefik ForwardAuth → `06` auth-service |
| Metrics | Prometheus |
| Dashboards | Grafana |
| Tracing | OpenTelemetry Collector + Jaeger / Tempo |
| Log Aggregation | Promtail + Loki |
| Rate Limiting | Traefik middleware + Redis |
| Local Orchestration | Docker Compose |
| CI Config | GitHub Actions per-service pipeline |

---

## 🔗 Service Dependencies

| Service | Gateway Interaction |
|---|---|
| `06` auth-service | ForwardAuth — validates JWT on every request |
| All 20 services | Downstream routing targets |
| Prometheus | Metrics scraping from all services |
| Grafana | Dashboard visualization |
| Loki | Log aggregation |
| Jaeger / Tempo | Distributed trace storage |
| Redis | Rate limit counters |

---

## 🔐 Security Notes

- ForwardAuth: every request validated against `06` before reaching backend
- HTTPS everywhere — TLS termination at Traefik
- Rate limiting: 5 req/min on login, 10 req/sec on AI endpoints
- CORS: only allow known origins (mobile app, web dashboard)
- Traefik dashboard behind auth — never publicly exposed
- All API keys managed via Vault or Docker secrets

---

## 🧪 Testing (Planned)

```bash
# Routing tests — verify each service reachable via gateway
curl http://localhost/api/auth/health

# Auth tests — unauthenticated requests rejected
curl -I http://localhost/api/users  # Expect 401

# Rate limit tests — verify 429 after threshold
for i in {1..10}; do curl -s http://localhost/api/auth/login; done

# Circuit breaker — downstream failure returns 503
```

---

## 📊 Key Observability Dashboards

| Dashboard | Description |
|---|---|
| RED Metrics | Per-service request rate, error rate, latency |
| Cross-Service Flow | End-to-end request lifecycle visualization |
| Alert Rules | Error rate > 1%, p99 > 500ms, service down |
| Distributed Traces | Full mobile request → multiple services |
| Log Explorer | All container logs searchable in Grafana |

---

<div align="center">

*Part of the [GlucoVision Platform](../01-glucovision-platform-architecture) — 21-Repo AI Diabetes Management System*

</div>
