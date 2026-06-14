# CaseCellShop Backend - Parte 1.B

Mini-servico backend em TypeScript para catalogo com cache, checkout assincrono e consulta de status de pedidos.

## O que foi implementado

- GET /products com cache L1 in-memory e TTL.
- POST /checkout com retorno 202 Accepted, idempotencia e fila assincrona.
- GET /orders/{orderId}/status para acompanhamento.
- OpenAPI em `openapi.yaml` e Swagger UI em `/docs`.
- Observabilidade com logs estruturados (requestId/correlationId/orderId), metricas Prometheus e trace stub.
- Protecao contra oversell com lock por produto + reserva atomica em memoria.
- Worker simulando integracao ERP com retry e falha terminal.

## Estrutura

- `src/api`: rotas e middlewares.
- `src/application`: casos de uso.
- `src/domain`: entidades e contratos (ports).
- `src/infra`: cache, repositores, mensageria, worker e lock.
- `src/observability`: logger, metricas, tracing.
- `tests`: testes de cache, API e concorrencia.

## Como rodar

```bash
npm install
npm run dev
```

Servidor local em `http://localhost:3000`.

## Endpoints

- `GET /products`
- `POST /checkout` (header obrigatorio `Idempotency-Key`)
- `GET /orders/{orderId}/status`
- `GET /metrics`
- `GET /docs`
- `GET /health`

Exemplo de checkout:

```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: abc-123" \
  -d '{"productId":"p1","quantity":1}'
```

## Decisoes e trade-offs

- Mocks locais em memoria para manter escopo pequeno e executavel.
- Mensageria local abstraida por interface.
- Cache L1 local para performance.

## Observabilidade e runbook

- Logs JSON com correlacao de request e erros de negocio/sistema.
- Metricas em `/metrics`:
  - `cache_hits_total`, `cache_miss_total`
  - `checkout_started_total`, `checkout_processed_total`
  - `checkout_queue_depth`, `checkout_processing_duration_ms`
  - `stock_lock_contention_total`
- Exemplo de alerta:
  - `checkout_processed_total{status="failed"}` com aumento continuo por 5 minutos.
- Exemplo de dashboard:
  - Throughput de checkout, latencia de processamento, profundidade de fila e taxa de cache hit.

## Testes

```bash
npm run test:e2e
npm test
npm run build
```

Cobertura minima esperada:
- Regras de negocio de checkout e idempotencia.
- Cache hit/miss/TTL.
- Concorrencia sem oversell.

Testes implementados incluem:
- Idempotencia explicita: mesma `Idempotency-Key` retorna o mesmo `orderId`.
- Fluxo assincrono com correlacao propagada para worker (requestId/correlationId/orderId).
- Suíte E2E por domínio:
  - `tests/e2e/products.e2e.spec.ts`
  - `tests/e2e/checkout.e2e.spec.ts`
  - `tests/e2e/orders.e2e.spec.ts`
  - `tests/e2e/observability.e2e.spec.ts`
  - `tests/e2e/contract.e2e.spec.ts`
