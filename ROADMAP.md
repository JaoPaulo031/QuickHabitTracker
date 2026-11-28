# Roadmap — requisitos do LIFE OS
## Fundação iOS (1.2)
SQLite, migração, tarefas simples, backup local criptografado e OTA configurável. Validar no iPhone e completar conexão Expo. Manter gamificação desativada por padrão, conforme a escolha do usuário.
## Produtividade
Dashboard integrado, projetos, recorrência, agenda/ICS, prioridades avançadas, rotinas, Pomodoro persistente, lembretes, pesquisa e hábitos quantitativos.
## Performance física
HealthKit (permissões e assinatura compatíveis), musculação, fichas e séries, corrida, medidas, fotos e nutrição. Não inventar métricas.
## Gestão da vida
Finanças BRL, estudos, flashcards, diário, metas e saúde. Todos no banco relacional com migrações e backup versionado.
## Inteligência
Analytics reais, automações idempotentes, coach local por regras, gamificação opcional (sem ativar por padrão).
## Desktop Linux (projeto separado)
Python/PySide6, SQLite, XDG, .deb, rclone crypt, systemd user timer, testes de backup/restauração, documentação e interoperabilidade por formato versionado. Antes de empacotar verificar Linux Mint e arquitetura. Backup não é sincronização; especificar conflitos antes de implementar sync.
## Estado
Código da 1.2 no repositório; compilação, testes CI e validação física são critérios de aceite. OTA exige conta Expo e novo build habilitado. Backup remoto automático, desktop e módulos avançados ainda não implementados.
