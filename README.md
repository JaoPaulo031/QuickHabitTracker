# Legendary OS 1.2 — iOS
Projeto pessoal local-first, baseado no QuickHabitTracker, fixado em ee7aa608a07ed24fc0540cd9c5e89bd55ad57a38. Este repositório guarda o overlay e os workflows; o build reconstrói a base original. Nenhum registro pessoal deve ser enviado a este repositório público.
## Implementado no código
- Hábitos e estatísticas, migração transacional do AsyncStorage para SQLite.
- Tarefas: cadastro, edição, conclusão/reabertura, exclusão confirmada, prioridade, data, Inbox, Hoje (inclui atrasadas), 7 dias e concluídas.
- Exportação lógica consistente de hábitos e tarefas, AES-256-GCM, chave aleatória de 256 bits, nonce aleatório, validação e restauração transacional com cópia preventiva.
- Expo Updates preparado; desabilitado se EXPO_PROJECT_ID não estiver configurado.
## Atualização OTA
Leia docs/ATUALIZACOES.md. É necessário vincular a conta Expo antes de compilar o IPA que habilita OTA. Não publique JS que dependa de novos módulos nativos no runtime existente. A publicação é manual e não utiliza dados pessoais.
## Limitações
Build e testes de CI precisam terminar; instalação, migração real e restauração no iPhone ainda requerem validação. Backup ao Drive é manual pelo compartilhamento do iOS. Não há sync desktop, HealthKit ou backup automático remoto. Banco local não é SQLCipher. O projeto desktop Linux e os demais módulos constam no ROADMAP.
