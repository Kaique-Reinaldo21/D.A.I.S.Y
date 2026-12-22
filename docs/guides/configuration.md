# Configuration / Configuração

[Contents / Sumário](../SUMMARY.md) · [Usage / Uso](usage.md)

## English

The CLI has no required API key or environment file. For chat, use a local Ollama installation with the `llama3.2:3b` model. The tested server version is 0.35.0. Check the local model list with `ollama list`. If the model is absent, `ollama pull llama3.2:3b` downloads it from the registry. This optional step requires network access and disk space.

If the server is stopped, run `ollama serve` in a separate terminal. Keep it on loopback. The client uses a fixed address and rejects Node's explicit environment proxy mode. If chat fails, check the model tag and local service before changing any settings.

## Português

A CLI não exige chave de API nem arquivo de ambiente. Para conversar, use o Ollama local com o modelo `llama3.2:3b`. A versão do servidor testada foi 0.35.0. Confira os modelos com `ollama list`. Se necessário, `ollama pull llama3.2:3b` baixa o modelo do registro. Essa etapa opcional exige rede e espaço em disco.

Se o servidor estiver parado, execute `ollama serve` em outro terminal. Mantenha o serviço em loopback. O cliente usa endereço fixo e recusa o modo explícito de proxy de ambiente do Node. Em caso de falha, confira o nome do modelo e o serviço local.

| Setting / Parâmetro | Value / Valor |
| --- | --- |
| Ollama chat | `http://127.0.0.1:11434/api/chat` |
| Router | JSON Schema · temperature 0 |
| Request timeout / Prazo por requisição | 30 s |
| Response limit / Limite da resposta | 64 KiB |
| Conversation history / Histórico em memória | 16 messages / mensagens |

The address belongs to Ollama. D.A.I.S.Y. does not expose an HTTP API.
O endereço pertence ao Ollama. A D.A.I.S.Y. não expõe uma API HTTP.
