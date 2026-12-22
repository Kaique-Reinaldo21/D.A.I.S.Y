# Visão arquitetural da D.A.I.S.Y.

D.A.I.S.Y. significa Dynamic Autonomous Intelligence System for You. É uma plataforma pessoal de IA para conversação, memória, voz e automação segura. A abordagem local-first mantém processamento, configuração e dados no dispositivo por padrão. Ollama é o provedor local. Integrações externas são opcionais e dependem de autorização explícita.

## Inteligência, autorização e execução

O fluxo planejado passa por Specifier, Planner, Executor, Cleaner, Hardener e QA. O Specifier explicita objetivos e critérios. O Planner organiza as etapas, o Executor solicita ações, o Cleaner normaliza resultados, o Hardener aponta riscos e o QA verifica critérios de aceite. Gates determinísticos validam transições, autorização e limites. O controlador encerra o ciclo por sucesso, ausência de progresso ou esgotamento do orçamento.

A Security Foundation protege a própria aplicação. Ela concentra autenticação, autorização, validação de argumentos, confirmação humana para ações sensíveis, isolamento de sessões e auditoria. O modelo propõe ações. A política determinística decide, e os adaptadores executam com menor privilégio. A D.A.I.S.Y. opera sem root e sem acesso irrestrito a comandos privilegiados.

## Evolução poliglota

TypeScript strict permanece a base principal. Rust, Python, JavaScript, Ruby, Go e outras linguagens podem ser avaliadas para responsabilidades específicas. A Sprint 02 preserva a arquitetura atual.

Antes de adotar outra linguagem, documente o problema e compare a proposta com uma solução em TypeScript. Demonstre um ganho concreto de segurança, desempenho, produtividade ou manutenção com evidências adequadas ao caso. Considere o custo de integração, as dependências, a complexidade de compilação e distribuição, o consumo de CPU e memória e a superfície de ataque. Se o ganho não justificar os custos, mantenha a implementação atual. Mudanças estruturais significativas e instalação de dependências exigem proposta e aprovação prévia.

Cada integração deve preservar os seguintes controles.

- **Contratos.** Defina interfaces estáveis com entradas, saídas, erros, limites e regras de compatibilidade explícitos. Valide os dados recebidos em tempo de execução.
- **Isolamento.** Restrinja os recursos e dados acessíveis a cada componente à sua responsabilidade. Documente como o isolamento é aplicado e quais permissões são necessárias.
- **Autorização.** A Security Foundation decide antes de qualquer efeito protegido. O componente não pode conceder permissões a si mesmo, confirmar ações pelo usuário ou executar por um caminho alternativo. Sem autorização válida, negue a ação.
- **Verificação.** Testes automatizados de integração devem exercitar o contrato entre os componentes, incluindo sucesso, dados inválidos, incompatibilidade, timeout e negação de acesso. Use dublês para verificar que ações negadas não produzem efeitos.

## Guardian

O Guardian é a direção planejada para proteger o computador. O monitoramento será independente do modelo, com baixo consumo. O escopo inclui recursos e diagnóstico do sistema, processos suspeitos, varredura de arquivos e downloads, integração com mecanismos consolidados de detecção de malware, conexões e acessos não autorizados, integridade de arquivos, atualizações de segurança, discos e backups.

O Guardian poderá recomendar otimizações com base em comportamento autorizado e usar Machine Learning para detecção de anomalias. Quarentena reversível, cancelamento de tarefas e suspensão de automações passarão pelos controles de autenticação, permissões, confirmação e auditoria da aplicação.

## Evolução e identidade

Estabilizar a CLI e seus contratos antes de expandir as ferramentas. Consolidar a Security Foundation e evoluir provedores, persistência e interfaces em módulos, com testes a cada etapa. Introduzir um monorepo quando houver mais de um consumidor do núcleo.

O conceito **Event Horizon Loop — Solar Ember** usa um buraco negro central envolvido por um laço de infinito. O símbolo representa inteligência, evolução contínua, autonomia e proteção. A identidade visual será original e não reproduzirá logotipos de outras marcas.

| Cor | Hex |
| --- | --- |
| Obsidian Black | `#100B09` |
| Crimson | `#DC143C` |
| Solar Flame | `#FF5722` |
| Ember Orange | `#FF9500` |
| Horizon Gold | `#FFC247` |
| Stellar Light | `#FFF1DC` |

Na Sprint 02, a CLI e o Router usam o mesmo executor autorizado. O Router pode solicitar consultas de sistema e RAM. Para abrir um aplicativo, a CLI apresenta os argumentos validados e exige confirmação humana de uso único. A autenticação remota e a auditoria persistente continuam planejadas.

Consulte o [modelo de ameaças](../security/threat-model.md), o [fluxo de autorização](../security/authorization.md) e a [identidade visual](../design/brand.md).
