# Modelo de ameaças da Security Foundation

O escopo é uma CLI local com privilégios do usuário e Ollama em loopback. A composição da aplicação, o catálogo registrado e o código das ferramentas são confiáveis. Texto da CLI, JSON do modelo e resultados de ferramentas são dados não confiáveis. A aplicação atribui sessão, origem e ação. Somente a entrada humana da CLI pode confirmar. A confirmação local depende do controle do terminal e não autentica fortemente a pessoa.

| Ameaça | Controle previsto |
| --- | --- |
| Prompt injection e conteúdo externo | Decisões tipadas em tempo de execução, lista restrita de consultas do modelo e confirmação exclusivamente humana. |
| Shell arbitrário, argumentos maliciosos e ferramentas desconhecidas | Executor único, nomes canônicos, schema fechado e allowlist de aplicações. Subprocessos com executável e argumentos fixos, sem shell. |
| Escalada de privilégios e contorno do executor | Política de negação por padrão, ações críticas bloqueadas e execução da CLI sem root. Código confiável no mesmo processo continua tendo a autoridade do usuário. |
| Reutilização de autorização e alteração de argumentos | Snapshot imutável por sessão, ferramenta e ação. Aprovação expira e é consumida antes do efeito. |
| Execução duplicada, concorrência e corridas | Reserva síncrona antes de qualquer espera, sequência monotônica por sessão e nenhuma repetição automática de resultado desconhecido. |
| Confusão entre sessões | Identidade atribuída pelo servidor da sessão local, limites de estado e descarte ao encerrar. |
| Vazamento de dados pessoais e credenciais | Auditoria estruturada sem prompts, argumentos nem conteúdo bruto. Minimização dos resultados enviados ao modelo. |
| Consumo excessivo de recursos | Limites de entrada, chamadas ao modelo, sessões, ações pendentes e auditoria. Prazos de confirmação e execução. |
| Solicitações futuras de dispositivos externos | Exposição remota fora do escopo. Pareamento, autenticação, transporte protegido e autorização contextual serão necessários. |

Os controles em memória são perdidos no reinício. Prazos limitam a espera, e uma ação já iniciada pode continuar. A proteção do computador pertence ao futuro Guardian, separado da política da aplicação.
