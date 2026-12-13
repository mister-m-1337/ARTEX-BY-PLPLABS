<div align="center">

<img src="web/public/logo.svg" width="84" alt="ARTEX — edição Polypus Labs" />

# ARTEX — Polypus Labs

**Plataforma de segurança ofensiva com agentes de IA, execução coordenada e evidências rastreáveis.**

Edição Polypus Labs · Base ARTEX 0.7.1

[Instalação](#instalação) · [Agentes](#estrutura-de-agentes) · [Melhorias desta edição](#melhorias-da-edição-polypus-labs) · [Documentação](#documentação) · [Licença](LICENSE)

</div>

## Apresentação

O **ARTEX — Polypus Labs** é uma edição derivada do [ARTEX original](https://github.com/BaaRai/ARTEX), preparada para evolução e personalização pela Polypus Labs. A plataforma permite organizar avaliações de segurança com modelos de linguagem, agentes coordenados, ferramentas de execução e registro de evidências.

A aplicação é hospedada no seu próprio ambiente. O planejamento distribui atividades entre executores, e os resultados alimentam grafos de ativos e de exploração. Achados podem ser associados às requisições e respostas HTTP que sustentam sua análise.

Este repositório contém o código-fonte e as adaptações desta edição. A base e as contribuições do projeto original permanecem identificadas; esta edição não representa uma publicação oficial do upstream.

## Recursos principais

- **Agentes coordenados:** decomposição de objetivos, planejamento, execução e acompanhamento humano.
- **Ativos e exploração:** organização dos alvos, atividades realizadas, fatos e resultados em grafos relacionados.
- **Evidências de segurança:** associação de achados ao tráfego HTTP capturado e ao histórico de execução.
- **Biblioteca de skills:** instruções operacionais com visibilidade configurada por agente.
- **Integrações MCP:** extensão das capacidades disponíveis conforme os vínculos e autorizações configurados.
- **Modelos configuráveis:** suporte a endpoints compatíveis com OpenAI/Anthropic e a modelos locais por Ollama.
- **Controle operacional:** escopo, aprovações, isolamento e orçamentos, conforme a configuração do ambiente.

## Estrutura de agentes

| Agente | Identificador | Responsabilidade |
| --- | --- | --- |
| Decompositor de objetivos | `goals` | Extrai objetivos verificáveis, restrições explícitas e escopo declarado. |
| Planejador | `planner` | Avalia o progresso e cria intenções de trabalho para os executores. |
| Interface principal | `mainagent` | Recebe orientações humanas e acompanha ou direciona uma tarefa. |
| Executor | `worker` | Executa uma intenção e registra fatos, achados e evidências. |
| Assistente de operações | `auto` | Administra recursos da plataforma pelas ferramentas vinculadas ao perfil. |
| Pentest em sessão única | `pentest` | Conduz uma avaliação pela interface de chat, com as ferramentas disponíveis. |

No motor de tarefas, o decompositor registra os objetivos; o planejador distribui atividades; os workers executam e devolvem resultados para reavaliação. A interface principal permite intervenção humana. Auto e Pentest utilizam o executor de chat e não entram automaticamente nesse ciclo.

## Melhorias da edição Polypus Labs

A biblioteca de skills recebeu:

- Busca por nome e descrição, com contador de resultados.
- Estados de carregamento, falha e nova tentativa.
- Organização responsiva para desktop e dispositivos móveis.
- Descarte de respostas atrasadas ao alternar arquivos e históricos, evitando conteúdo de uma seleção anterior.

A base importada corresponde ao commit upstream `6479ed7`. A importação iniciou um novo histórico neste repositório. A identificação “Polypus Labs” distingue esta edição; a documentação não altera os nomes internos nem traduz integralmente a interface.

## Instalação

Pré-requisitos: Git, Docker e Docker Compose. O processo abaixo compila o código deste repositório. Os Dockerfiles usam Go 1.26.12 com digest fixado. Em builds nativos, use essa versão ou uma versão com as correções correspondentes; Go 1.27 exige pelo menos o patch 1.27.5. O mínimo em `go.mod` não substitui a atualização de uma ferramenta instalada de outra linha.

```bash
git clone https://github.com/mister-m-1337/ARTEX-BY-PLPLABS.git
cd ARTEX-BY-PLPLABS
cp .env.example .env
```

Edite `.env` e defina `POSTGRES_PASSWORD` e `ARTEX_RUNNER_TOKEN` com valores próprios, fortes e diferentes. Configure também as opções necessárias ao seu ambiente. Não envie esse arquivo ao GitHub.

**Linux:**

```bash
docker compose up -d --build
```

**Docker Desktop no macOS ou Windows:**

```bash
docker compose -f docker-compose.yml -f docker-compose.desktop.yml up -d --build
```

Acesse **http://localhost:8787**. Na configuração inicial, utilize o token exibido nos logs do serviço:

```bash
docker compose logs artex
```

Depois, configure seu provedor de IA em **System → LLM**. Os nomes dos menus seguem a interface existente. Consulte o [guia técnico de instalação](INSTALL.md), em inglês, para detalhes e solução de problemas.

O repositório não inclui credenciais, bancos de dados, históricos privados de tarefas, pesos de modelos ou imagens Docker personalizadas da instalação local. Imagens e releases do upstream são mantidos pelo projeto original e não incluem necessariamente as alterações desta edição.

## Capturas da plataforma

As imagens abaixo documentam a interface da base original; não representam uma tradução completa ou um novo tema Polypus Labs.

| Tarefas | Grafo de exploração |
| --- | --- |
| ![Lista de tarefas](screenshots/tasks.png) | ![Grafo de exploração](screenshots/graph.png) |

## Documentação

- [Identidade e origem da edição Polypus Labs](docs/PLPLABS.md).
- [Validação das melhorias da biblioteca de skills](docs/skills-ui-qa-20261212.md).
- [Verificação da importação do projeto](docs/import-qa-20261213.md).
- [Análise técnica e plano de melhorias](docs/auditoria-20261213/ANALISE.md).
- [Manual técnico original](README.upstream.md), em inglês.
- [Instalação detalhada](INSTALL.md), em inglês.
- [Política de segurança](SECURITY.md), em inglês.
- [Histórico de alterações do upstream](CHANGELOG.md).

## Origem e licença

Esta edição deriva do [ARTEX, mantido no repositório BaaRai/ARTEX](https://github.com/BaaRai/ARTEX). Os créditos e a licença do projeto original foram preservados em [LICENSE](LICENSE) e nos arquivos de origem.

**Edição e adaptações: Polypus Labs.** Consulte a licença GNU AGPL versão 3 no arquivo LICENSE para as condições aplicáveis.
