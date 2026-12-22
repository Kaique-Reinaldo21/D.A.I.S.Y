# Safe operation / Operação segura

[Contents / Sumário](../SUMMARY.md) · [Authorization / Autorização](../security/authorization.md) · [Threat model / Modelo de ameaças](../security/threat-model.md)

## English

Use a regular Linux account and a terminal you control. Treat text labeled **Modelo local** as untrusted. Never paste passwords, tokens or private records. The local service can retain requests even when the CLI discards its history.

Before confirming an application launch, compare the displayed name with your request. If it differs, enter `cancelar`. If the CLI reports an unknown result, check for an existing application or process before restarting. Restarting loses the in-memory block and audit events.

## Português

Use uma conta Linux sem privilégios de root e um terminal sob seu controle. Trate o texto identificado como **Modelo local** como conteúdo não confiável. Evite senhas, tokens e registros privados. O serviço local pode reter solicitações mesmo após a CLI descartar seu histórico.

Antes de confirmar uma abertura, compare o nome exibido com o aplicativo solicitado. Em caso de divergência, digite `cancelar`. Diante de resultado desconhecido, verifique se o aplicativo ou processo já existe antes de reiniciar. O reinício descarta o bloqueio em memória e os eventos de auditoria.

| Situation / Situação | Action / Ação |
| --- | --- |
| Invalid Router decision / Decisão inválida | No tool runs. Check local model compatibility. / Nenhuma ferramenta é executada. Confira a compatibilidade do modelo. |
| Confirmation expired / Confirmação expirada | Review the request again. / Revise o pedido novamente. |
| Audit unavailable before dispatch / Auditoria indisponível antes do despacho | Keep the action blocked and investigate locally. / Mantenha a ação bloqueada e investigue localmente. |
