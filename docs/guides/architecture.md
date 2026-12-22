# Architecture and security / Arquitetura e segurança

[Contents / Sumário](../SUMMARY.md) · [Architecture vision](../architecture/vision.md) · [Authorization](../security/authorization.md) · [Threat model](../security/threat-model.md)

## English

1. The CLI reads bounded input. A tool session resolves local commands first. Unrecognized questions can reach the Router through Ollama.
2. The Router proposes a chat or a read-only query. The application checks the structured decision. Only system and RAM queries are available to the model.
3. The Security Manager checks the session, action sequence, policy and arguments before dispatch. Launching an allowlisted application requires a local one-time confirmation.
4. The CLI displays local results. The model receives only selected fields from approved queries. The last 512 audit events stay in memory.

Use only trusted internal tools. Catalog sealing cannot isolate code already running in the process. The local model service is unauthenticated and may retain input. If a sensitive effect is uncertain, further sensitive actions are blocked within that manager. Check the effect manually before restarting. Audit records and the block do not survive a restart.

TypeScript strict remains the foundation. Other languages require a documented benefit, explicit interfaces and integration tests. The full multi-agent loop and Guardian are future work.

## Português

1. A CLI limita a entrada durante a leitura. A sessão resolve primeiro os comandos locais. Perguntas não reconhecidas podem chegar ao Router pelo Ollama.
2. O Router propõe conversa ou consulta de leitura. A aplicação valida a decisão estruturada. O modelo só pode solicitar consultas de sistema e RAM.
3. O gerenciador de segurança confere sessão, sequência da ação, política e argumentos. A abertura de um aplicativo permitido exige confirmação local de uso único.
4. A CLI exibe os resultados locais. O modelo recebe apenas campos selecionados das consultas autorizadas. Os últimos 512 eventos de auditoria ficam em memória.

Use apenas ferramentas internas confiáveis. O fechamento do catálogo não isola código já em execução no processo. O serviço local do modelo não é autenticado e pode reter entradas. Um efeito sensível incerto bloqueia outras ações sensíveis nesse gerenciador. Verifique o efeito antes de reiniciar. A auditoria e o bloqueio não sobrevivem à reinicialização.

TypeScript strict continua como base. Outras linguagens exigem benefício documentado, interfaces explícitas e testes de integração. O ciclo multiagente completo e o Guardian são propostas futuras.
