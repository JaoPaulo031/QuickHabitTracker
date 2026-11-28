# Changelog
## 1.4.0
- Importação de métricas por Atalhos (texto versionado, arquivos ou colagem), leitura opcional ao abrir.
- Migração SQLite v2, backup v2 com métricas importadas e compatibilidade de leitura com backups v1.
- Sem garantia de acesso à pasta do convidado no FlekDeck; automação depende de teste físico.
- Testes de formato, unidades e deduplicação configurados.
## 1.3.0 experimental
- Painel Saúde em destaque, leitura HealthKit sob autorização, métricas reais sem índices simulados.
- Testes de união de intervalos de sono e conversão de VFC.
- Novo runtime nativo; assinatura HealthKit precisa de validação no aparelho.
## 1.2.0
- Migração para SQLite com tabelas relacionais, histórico de hábitos e tarefas.
- Tarefas e filtros básicos.
- Backup/restauração criptografados com compartilhamento manual.
- Configuração condicional de OTA e workflow manual de publicação.
- Testes de modelo e round-trip criptográfico configurados em CI.
## 1.1.0
- Interface monocromática em português, múltiplos hábitos, estatísticas.
