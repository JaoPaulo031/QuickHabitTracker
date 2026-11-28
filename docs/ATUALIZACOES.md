# Configuração única de OTA
1. Crie uma conta gratuita em https://expo.dev/ e um projeto Legendary OS próprio pelo painel (ou eas init em uma cópia local do projeto reconstruído). Copie o UUID do projeto e o nome da conta proprietária.
2. No repositório GitHub, Settings > Secrets and variables > Actions > Variables: crie EXPO_PROJECT_ID (UUID) e EXPO_OWNER (conta). Não são credenciais.
3. No painel Expo, gere um token de acesso para publicação. Em GitHub > Settings > Secrets and variables > Actions > Secrets, crie EXPO_TOKEN. Nunca cole o token no chat ou em arquivos. Revogue se exposto.
4. Actions > Gerar IPA iOS sem assinatura > Run workflow. Instale o IPA compatível sem apagar o anterior, se o instalador permitir; exporte backup antes. A compilação sem projeto gera uma versão offline sem OTA.
5. Abra Dados e confira 'OTA configurada'. Execute Publicar atualização OTA (iOS) manualmente para alterações JS compatíveis. O app usa HTTPS do Expo e verifica no lançamento; também permite checagem manual.
6. Mudanças em módulos nativos, permissões, SDK ou runtime exigem incrementar runtimeVersion em scripts/brand.py e recompilar. Nunca habilite publicação automática de código não revisado. A autenticação de manifesto por certificado próprio não foi habilitada nesta fase.
7. Valide um update real no dispositivo antes de considerar OTA concluída. Não contrate plano pago; confira limites gratuitos da conta Expo.
