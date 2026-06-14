# PROMPT.md

## 1) Prompt para criar a estrutura do backend

Crie um backend em TypeScript com Express para um desafio tecnico.
Quero estrutura limpa por camadas: api, application, domain, infra, observability e tests.
Inclua endpoints GET /products, POST /checkout e GET /orders/:orderId/status.
Use apenas componentes locais e em memoria para manter o projeto executavel sem dependencias externas.

## 2) Prompt para gerar testes e mocks

Gere testes automatizados com mocha para API e regras de negocio.
Crie mocks locais para tudo que seria externo.
Quero cenarios de sucesso, erro de validacao, idempotencia, estoque insuficiente, produto inexistente, concorrencia e fluxo assincrono.
Pode gerar 100% dos testes e 100% dos mocks.

## 3) Prompt para gerar a mensageria mockada (fila e worker)

Crie uma interface de mensageria para checkout assincrono e implemente uma versao mock local em memoria.
Preciso de fila simples com publish/consume, worker de processamento, retry com limite, status terminal (COMPLETED/FAILED) e logs com orderId.
Pode gerar 100% da ideia e implementacao da mensageria mockada.

## 4) Prompt para gerar metricas de observabilidade

Adicione metricas para API, cache e checkout assincrono.
Inclua endpoint /metrics e instrumentacao minima para demonstrar comportamento do sistema.
siga as metricas abaixo:
- cache_hits_total: conta quantas leituras vieram do cache.
- cache_miss_total: conta quantas leituras nao encontraram cache.
- checkout_started_total: total de checkouts iniciados.
- checkout_processed_total{status}: total de checkouts processados por resultado (retry, completed, failed).
- checkout_processing_duration_ms: tempo de processamento do checkout no worker.
- checkout_queue_depth: tamanho atual da fila de checkout.
- stock_lock_contention_total: quantas vezes houve disputa de lock de estoque.
- http_request_duration_ms: latencia das requisicoes HTTP por rota/metodo/status.
