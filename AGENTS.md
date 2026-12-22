# Instruções de desenvolvimento da D.A.I.S.Y.

- Evolua o projeto incrementalmente. Preserve o histórico Git, alterações locais e os contratos existentes. Aplique SOLID e Clean Code com módulos pequenos, responsabilidades claras e dependências explícitas.
- Mantenha TypeScript strict como base principal. Evite `any`. Trate dados externos como `unknown` e valide estrutura, valores e limites antes de processá-los.
- Avalie outras linguagens conforme a [diretriz de evolução poliglota](docs/architecture/vision.md#evolução-poliglota). Justifique cada adoção com benefícios verificáveis e custos de integração e operação. Apresente a proposta e aguarde aprovação antes de mudanças estruturais significativas ou instalação de dependências.
- Em qualquer linguagem, isole componentes, defina contratos explícitos e interfaces estáveis e cubra a integração com testes automatizados. Nenhum componente pode contornar a Security Foundation ou ampliar as próprias permissões.
- Preserve a arquitetura multiagente inspirada em Robert C. Martin (Uncle Bob). Dê a cada agente uma responsabilidade distinta. Use gates determinísticos, critérios de aceitação objetivos e ciclos com orçamento e parada explícita.
- Aplique segurança por padrão e menor privilégio. O modelo propõe ações e a aplicação as autoriza por política determinística. Exija confirmação humana para ações sensíveis. Proíba shell arbitrário e execução da D.A.I.S.Y. como root.
- Proteja credenciais e dados pessoais. Evite incorporá-los ao código, histórico, testes, logs ou contexto do modelo. Envio de dados para serviços externos requer autorização explícita.
- Inclua testes automatizados para mudanças de comportamento e execute checagem de tipos, testes e build isolado. Use dublês para serviços e efeitos colaterais. Testes devem evitar ações destrutivas, aplicativos reais e dados pessoais.
- Obtenha aprovação antes de commit, push, merge ou instalação de dependências. Preserve alterações locais e evite operações destrutivas no Git.
- Trate o Guardian como direção futura de proteção do computador. Mantenha-o separado da Security Foundation, com monitoramento de baixo consumo independente do modelo e ações submetidas à política determinística da aplicação.
