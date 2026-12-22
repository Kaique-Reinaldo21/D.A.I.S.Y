# Usage / Uso

[Contents / Sumário](../SUMMARY.md) · [Security / Segurança](security.md)

## English

Run `npm run dev` from the project directory. Enter commands at the **Você >** prompt. The README language does not change the Portuguese interface. Recognized commands run locally. Other questions normally go to the local Router. Avoid entering secrets or personal information.

## Português

Execute `npm run dev` na raiz do projeto. Digite os comandos após **Você >**. A interface permanece em português em todas as traduções do README. Os comandos reconhecidos são locais. Outras perguntas normalmente seguem para o Router local. Evite digitar segredos ou dados pessoais.

| Input / Entrada | Expected result / Resultado esperado |
| --- | --- |
| `ajuda` | List registered commands / Listar comandos disponíveis |
| `ram` | Show memory usage / Mostrar uso de memória |
| `sistema` | Show system details locally / Exibir detalhes do sistema localmente |
| `Quanto é dois mais três?` | Ask the local model / Consultar o modelo local |
| `abrir firefox` | Request confirmation / Solicitar confirmação |
| `cancelar` | Discard the pending request / Descartar o pedido pendente |
| `sair` | End the session / Encerrar a sessão |

## Confirmation / Confirmação

To try the prompt without launching anything, enter `abrir firefox` and then `cancelar`. Launching requires an interactive terminal and the matching Linux installation. Check the displayed application before typing `sim` followed by the six-digit code. The code expires after 30 seconds. Three invalid replies cancel the request.

Para testar sem abrir o aplicativo, digite `abrir firefox` e depois `cancelar`. A abertura exige terminal interativo e a instalação Linux prevista no catálogo. Confira o aplicativo antes de digitar `sim` seguido do código de seis dígitos. O código expira em 30 segundos. Três respostas inválidas cancelam o pedido.

If the result is unknown, check the application manually before restarting. Ctrl+C does not undo an existing effect.

Se o resultado for desconhecido, verifique o aplicativo manualmente antes de reiniciar. Ctrl+C não desfaz um efeito já iniciado.
