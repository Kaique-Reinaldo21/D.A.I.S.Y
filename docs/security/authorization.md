# Autorização na CLI

A CLI atribui o UUID de sessão, a origem (`cli` ou `model`) e um número de ação crescente. O catálogo resolve nomes, aliases e comandos sem executar ferramentas. O executor recebe o nome canônico, verifica sessão e sequência, aplica a política e valida os argumentos contra um schema fechado. Os tipos permitidos nesta versão são string, número e booleano. Ferramentas sem schema aceitam somente um objeto vazio.

| Classificação | Política |
| --- | --- |
| `safe` | Ajuda, saudação, sobre, saída, sistema e RAM. Processos e rede também estão classificados, mas seguem fora do catálogo ativo. O modelo pode solicitar apenas sistema e RAM. |
| `confirmation` | Abertura de aplicativo da lista local, exclusivamente pela CLI. |
| `critical` | Bloqueada. Nenhuma ferramenta atual está nessa categoria. |

`cancelar` é um comando de controle da CLI que descarta coleta ou confirmação. A saída continua acessível durante esses estados. A coleta do nome do aplicativo prepara argumentos sem disparar efeitos. A abertura exige `sim` seguido de espaço e do código aleatório de seis dígitos exibido no terminal. O código pertence ao pedido e não entra na auditoria. `não` recusa. Três respostas inválidas cancelam o pedido. O pedido expira em 30 segundos. O snapshot imutável de argumentos fica associado à sessão, à ferramenta e ao ID da ação. O executor remove o pedido antes de iniciar o subprocesso. Confirmação local depende de quem controla o terminal e não autentica fortemente identidade.

Há até 32 sessões, uma confirmação e uma execução ativa por sessão e até oito execuções em andamento no processo. A expiração descarta os argumentos pendentes, o encerramento descarta a sessão e os IDs consumidos são representados pelo maior ID visto de cada sessão. A identidade completa de uma ação é o par sessão e sequência. A política rejeita IDs repetidos ou fora de ordem. Em 10 segundos sem resultado, a operação é marcada como `UNKNOWN_RESULT`. O slot continua ocupado até o trabalho subjacente terminar. Esse prazo não desfaz efeitos nem encerra automaticamente subprocessos. A aplicação não repete uma ação automaticamente. A deduplicação em memória não garante execução única após reiniciar o processo ou após reenviar a intenção como uma nova ação.

O lançamento usa caminhos absolutos da lista Linux, ambiente selecionado e sem shell. O resultado de sucesso indica que o processo foi iniciado. A presença de janela ou o funcionamento do aplicativo continuam sem verificação. Instalações com executáveis em outros caminhos precisam de uma entrada explícita no catálogo. A CLI recusa iniciar como root.

## Auditoria e modelo

A interface síncrona de auditoria recebe somente data, sessão, ação, ferramenta conhecida ou marcador genérico, origem, risco, decisão, estado e motivo padronizado. O adaptador padrão mantém os últimos 512 eventos em memória. Nenhum registro vai para o modelo. Se o adaptador falhar antes do efeito, a execução é bloqueada. Uma falha de registro posterior é indicada sem repetir ou desfazer a ação. Eventos de negativa, cancelamento e expiração são emitidos na medida em que o adaptador estiver disponível. O buffer é volátil e não oferece trilha durável ou protegida contra adulteração.

O Router recebe um catálogo de consultas de leitura. A decisão precisa corresponder ao formato esperado, e o executor revalida o pedido independentemente do modelo. As chamadas usam loopback, recusam redirecionamentos, têm prazo de 30 segundos e aceitam até 64 KiB de resposta. A conversa mantém até 16 mensagens anteriores por instância. Somente projeções explicitamente preparadas de sistema e RAM são enviadas ao modelo, sem hostname e nome de usuário. O conteúdo do modelo segue sendo dado não confiável.

O catálogo e os adaptadores são código confiável no mesmo processo. A política não isola código JavaScript arbitrário, não fornece autenticação de rede e não protege o computador como um antivírus. O futuro Guardian terá escopo separado.

## Reforços e limites da Sprint 02

A CLI verifica UID real e efetivo no Linux. A abertura de aplicativos exige entrada e saída em terminal interativo. Um pseudoterminal também satisfaz esse controle. Quem controla o terminal ainda pode responder. A CLI não mantém histórico de linhas. O texto digitado ainda pode aparecer na tela e no histórico de rolagem do terminal.

O registro copia e congela os metadados e o schema das ferramentas. A aplicação confia no código registrado, inclusive em funções de preparação e reconhecimento. Não carregue extensões não confiáveis no mesmo processo. A autorização do modelo permite apenas consultas de sistema e RAM. O executor descarta dados brutos e indicadores de controle da CLI nessa origem. Uma projeção ausente, sensível ou maior que 1.024 unidades UTF-16 falha de forma fechada.

O transporte usa 127.0.0.1:11434 e recusa a configuração explícita de proxy de ambiente do Node. O serviço não é autenticado. Trate qualquer resposta como não confiável e considere que o serviço pode reter o que receber. O cliente rejeita UTF-8 inválido, erros declarados, respostas sem `done: true` e chamadas de ferramenta no campo message.tool_calls. Um filtro de padrões comuns tenta impedir o envio de e-mails e credenciais identificáveis ao Router e ao chat. Pode haver falsos positivos e omissões. Evite digitar segredos. O histórico do chat pode conter texto pessoal. Consultas de ferramenta não recebem o histórico e o turno inteiro fica fora dele. A projeção de sistema inclui somente plataforma, arquitetura e quantidade de CPUs lógicas. Encerrar a CLI descarta as referências ao histórico, sem garantia de apagamento físico.

Ctrl+C fecha a sessão, sinaliza o cancelamento do transporte e das ferramentas e impede o início de uma ação ainda na fila do executor. Ferramentas já iniciadas precisam cooperar com o sinal. Um processo lançado pode permanecer ativo. A CLI limita a entrada durante a leitura a 4.096 unidades UTF-16 com buffer de 12.289 bytes, incluindo espaço para CR. Descarta linhas excessivas até LF ou fim de arquivo e cancela pedidos pendentes. O terminal do sistema pode impor limites menores. A CLI não é um serviço de rede para entrada hostil contínua.

## Aceite local e recuperação

A CLI fecha o catálogo após registrar as ferramentas internas. O fechamento rejeita inclusões posteriores antes de ler metadados. Não existe carregador de plugins. Código arbitrário já executando no processo está fora dessa proteção.

Apenas uma operação sensível pode executar por gerenciador. O executor verifica conflitos ao criar o pedido e ao consumir a confirmação. Timeout, interrupção com resultado incerto ou falha após o despacho bloqueiam novas operações sensíveis em todas as sessões desse gerenciador. Uma conclusão tardia não libera o bloqueio. Consultas continuam disponíveis quando há capacidade. Não há repetição automática. Verifique manualmente o efeito antes de reiniciar a CLI. O bloqueio não atravessa processos nem reinícios.

A auditoria local mantém até 512 eventos voláteis. Gravar em disco ampliaria a retenção de metadados sem oferecer por si só proteção contra adulteração. Para uso com exigência de rastreabilidade durável, definir antes o proprietário do armazenamento, permissões exclusivas, limites de tamanho e idade, rotação, integridade, descarte e tratamento de falhas de escrita. Testar disco cheio, acesso negado e recuperação após interrupção antes de habilitar persistência.

## Validação operacional da Sprint 02

A reprodução com Ollama 0.35.0 e `llama3.2:3b` retornou uma proposta `TOOL_CALL` sem `reasoning` para uma pergunta fictícia de conversa. O modo JSON anterior não impunha os campos do contrato. O Router agora envia um JSON Schema fechado em `format`, com temperatura zero e exemplos por assunto. O chat comum mantém suas opções anteriores.

- `CHAT` exige somente `action` e `reasoning` (até 512 unidades UTF-16).
- `TOOL_CALL` também exige `toolName` do catálogo oferecido e `parameters` vazio. Sem consultas disponíveis, só existe a alternativa de conversa.
- Campos repetidos, adicionais ou ausentes, respostas truncadas e nomes não oferecidos são rejeitados. Não há correção automática, repetição ou execução alternativa. A autorização continua no executor.

Na rodada final, o Router classificou corretamente conversa, RAM e sistema. As duas consultas foram apenas classificadas. A CLI executou ajuda, respondeu “Lume” à pergunta fictícia e encerrou normalmente. Router e chat retornaram HTTP 200. Nenhum resultado de ferramenta foi enviado ao modelo durante a verificação. Os testes automatizados passaram (48/48), assim como a checagem estrita e o build isolado.

O schema restringe a estrutura. A classificação semântica continua sujeita a erro, mesmo com temperatura zero. A validação operacional não cobre abertura de aplicativos, autenticação do serviço ou recuperação entre processos. Permanecem os limites de confiança, retenção e recuperação descritos acima.
