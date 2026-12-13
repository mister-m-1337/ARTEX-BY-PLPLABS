# Análise técnica — ARTEX, edição Polypus Labs

Data: 13/12/2026. Base auditada: `a819e084`, com correções desta entrega. Este documento apresenta uma análise transversal de arquitetura, execução de agentes, segurança, interface, dependências, testes e distribuição. A revisão de código foi dirigida aos limites de confiança e fluxos principais; não representa revisão linha a linha de todos os arquivos, certificação ou prova de ausência de vulnerabilidades.

## Parecer

A base dispõe de mecanismos relevantes de controle: separação de planejador e executores, rastreabilidade, criptografia de segredos, aprovações, validação de escopo e execução isolada por tarefa. A principal dívida da edição Polypus Labs é transformar uma importação do upstream em uma distribuição com identidade, automação, releases, suporte e validação próprios.

Nesta etapa foram corrigidos problemas comprovados do editor e do catálogo de traduções, atualizadas dependências de desenvolvimento e rede, alinhadas as imagens de compilação e ativado um canal privado para relatos de segurança. A existência desses controles não demonstra segurança absoluta; isolamento de vários clientes e comportamento dos modelos não foram certificados.

## Arquitetura e dados

- Backend em Go, API HTTP, interface Next.js/React exportada e incorporada ao binário.
- PostgreSQL armazena configurações, ativos, exploração, atividades e achados. Tráfego e arquivos de execução têm armazenamento adicional.
- Dois grafos relacionados: ativos conhecidos e histórico de exploração. Evidências podem vincular achados às requisições/respostas capturadas.
- `server/engine.go` coordena tarefas e workers; `server/task_llm.go` resolve perfis e políticas de modelos por tarefa.
- O módulo mantém a identidade upstream `github.com/Autumn-27/artex`. Renomeá-lo exige atualizar importações e integrações; não é necessário para exibir a marca Polypus Labs.
- Há arquivos grandes, como `server/server.go` (~4.900 linhas), `server/server_mgmt.go` (~3.100) e `agent/tools.go` (~3.000). A divisão futura deve seguir domínios e preservar contratos, sem reescrita ampla simultânea.

## Agentes e uso de IA

| Papel | Implementação | Responsabilidade e limite |
| --- | --- | --- |
| `goals` | `agent/goals.go` | Registra objetivos, restrições explícitas e escopo. Exige submissão estruturada por ferramenta e faz uma retentativa quando o contrato não é cumprido. |
| `planner` | `agent/planner.go` | Consulta o estado, cria intenções, avalia objetivos e pode direcionar/interromper trabalhos. |
| `worker` | `agent/worker.go` | Executa uma intenção, registra resultados e termina. Concorrência por goroutines; identidade da transcrição vinculada à intenção. |
| `mainagent` | `agent/mainagent.go` | Interface humana da tarefa, com orientações, objetivos e intenções prioritárias. Não recebe shell/WebFetch no conjunto básico. |
| `auto` | `agent/chat.go` e ferramentas de plataforma | Chat administrativo, sem shell/arquivos/WebFetch no conjunto básico. Capacidades dependem dos vínculos efetivos. |
| `pentest` | `agent/chat.go` | Chat de execução com ferramentas, arquivos e WebFetch; não cria automaticamente o ciclo Planner/Workers. |

Os seis papéis não significam seis modelos independentes. A resolução de perfis, cadeia de fallback e rotação pode compartilhar provedores. Skills, MCP e ferramentas vinculadas alteram as capacidades efetivas; portanto, nomes e prompts não substituem inspeção dos vínculos.

Orçamentos de tokens, turnos e execução são configuráveis. Valores zero em alguns parâmetros representam ausência daquele limite. Antes de uso continuado, definir limites por tarefa/intenção, concorrência e critérios de encerramento. Não foi feita alteração silenciosa nesses valores, nem benchmark de qualidade/custo de modelos.

## Achados e prioridade

| ID | Prioridade | Evidência e impacto | Situação |
| --- | --- | --- | --- |
| UI-01 | Alta | Falha ao ler um arquivo deixava editor vazio disponível para edição/salvamento. Reproduzida em Playwright com HTTP 500 simulado. | Corrigido: editor e salvar bloqueados até carregar o arquivo selecionado; erro explícito e retentativa. |
| UI-02 | Alta | Troca de arquivo descartava rascunho sem confirmação; resposta de save podia limpar o estado de alterações feitas depois do envio. | Corrigido: confirmação na troca, proteção de saída do navegador e controle de revisão do conteúdo durante save. |
| I18N-01 | Média | `test:i18n` falhava porque três mensagens introduzidas anteriormente não existiam nos catálogos. | Corrigido nas três línguas existentes; novas mensagens também cadastradas. |
| DEP-01 | Alta, desenvolvimento | `npm audit` inicial: 20 dependências sinalizadas (2 críticas, 11 altas, 7 moderadas); `--omit=dev`: zero. | Cadeia de desenvolvimento atualizada; auditoria final sem alertas conhecidos na consulta. Não houve demonstração de exploração do aplicativo. |
| DEP-02 | Alta, compilação/rede | Scanner Go sinalizou avisos em módulos/stdlib. O host usava Go 1.27.2, diferente do mínimo/Docker 1.26.11; esses resultados não devem ser confundidos. | `x/net` 0.64.0, `x/crypto` 0.60.0 e builds fixados em Go 1.26.12; digests oficiais atualizados para os quatro Dockerfiles. Scanner final executado com essa ferramenta. Em builds nativos, uma ferramenta local Go 1.27.2 não é corrigida por aumentar o mínimo do módulo; usar Go 1.26.12 ou Go 1.27.5+ explicitamente. |
| GOV-01 | Média | Política de segurança encaminhava relatos ao upstream e canal privado do fork estava desativado. | Canal privado ativado no GitHub e link da edição corrigido em SECURITY.md. |
| CI-01 | Alta, manutenção | GitHub Actions desativado no repositório; workflows herdados incluem bot e publicação em namespace upstream. | Pendente: substituir/adaptar workflows e habilitar somente verificações próprias. Não reativar publicação/bot por efeito colateral. |
| AUTH-01 | Alta se houver múltiplos clientes | Login usa conta administrativa única (`ARTEX`) e o middleware autentica o portador do JWT. A revisão não identificou contrato de tenant/RBAC independente. | Decisão arquitetural pendente: manter operação administrativa isolada ou implementar contas, funções e autorização por recurso com migrações e testes. Não tratar como SaaS multiempresa pronto. |
| OPS-01 | Alta, operação contínua | Limites são configuráveis e podem ficar ilimitados. | Definir presets explícitos de orçamento/concorrência, com telemetria e validação; sem mudar tarefas existentes nesta entrega. |
| PERF-01 | Média | Ao carregar skills, a página faz uma consulta de visibilidade por skill, além das consultas principais. | Pendente: carregar somente a seleção ou oferecer API agregada; medir antes/depois com biblioteca grande. |
| UX-01 | Média | Não há catálogo pt-BR; a marca e versão da interface ainda vêm da configuração original (`web/package.json` informa 2.2.0, distinto da base ARTEX 0.7.1). | Pendente: tradução consistente, marca/versionamento próprios e testes de placeholders, datas e números. Não declarar a interface traduzida. |
| DATA-01 | Média | O backend grava conteúdo por caminho resolvido; não há controle de versão/ETag nesse fluxo do editor. | Pendente: controle de concorrência entre abas/operadores e escrita atômica. A correção de revisão no frontend evita uma corrida local, não resolve gravações concorrentes de múltiplos clientes. |
| KILL-01 | Alta fora do sandbox Linux | A limpeza local de processos escapados usa `/proc` e subreaper e retorna sem limpeza em outras plataformas. O teste adversarial executado no macOS falhou antes da correção do escopo do teste. | Restrição declarada: esse teste roda somente em Linux; caso Linux verificado em contêiner descartável. Não é correção da limitação do runtime local no macOS; manter sandbox obrigatório em Docker para execução operacional. |
| KILL-02 | Alta se usar execução local compartilhada | Em `findLocalTaskPIDs`, quando `priv.Enabled`, a seleção usa o UID executor e não filtra pelo diretório da tarefa. | Risco identificado por leitura: tarefas que compartilham esse UID podem ter processos selecionados juntas. Não reproduzido com duas tarefas nesta etapa; validar antes de oferecer concorrência nesse modo. O sandbox por tarefa tem uma fronteira diferente. |
| ARCH-01 | Média | Módulos grandes e misturam domínios. | Separar gradualmente skills, modelos, integrações e autenticação, com contratos e testes antes/depois. |

As prioridades combinam impacto e contexto de uso; não são pontuações CVSS. Itens de arquitetura/operação não constituem automaticamente vulnerabilidades exploráveis.

## Segurança: controles revisados e limites

- Autenticação por bearer JWT, com validação de algoritmo/expiração e estado de senha. Chaves fora do diretório navegável; arquivos criados com permissões restritas.
- A sessão não é o cookie marcador da interface. Isso e a política CORS reduzem requisições forjadas por páginas de outra origem; não eliminam o impacto de XSS. O token permanece no localStorage.
- Segredos selados com AES-GCM e associação ao campo/coluna. Essa proteção se aplica aos campos implementados, não deve ser presumida para todo arquivo de tráfego/transcrição. Backups precisam incluir as chaves e dados de forma coordenada, com teste de restauração. Restauração completa não foi executada nesta etapa.
- Upload de skills limita tamanho comprimido, total expandido, tamanho por arquivo e quantidade de entradas. Validação de nomes, caminhos e symlinks tem testes dedicados.
- Resolução de caminhos protege contra escapes conhecidos. Fluxos que verificam e depois abrem um caminho precisam continuar sendo tratados como possíveis condições de corrida sob alteração concorrente do filesystem; esta auditoria não demonstrou um escape novo.
- Sandbox padrão exigido no Compose; o runner tem acesso ao socket Docker, ficando numa fronteira privilegiada. Isolamento da rede, autenticação do runner e integridade das imagens são essenciais.
- Saídas de ferramentas são delimitadas como conteúdo não confiável por padrão. Isso reduz confusão de instruções, mas não prova imunidade a prompt injection.
- Aprovação, hooks e vínculos efetivos devem ser examinados em conjunto: `PermissionModeBypass` no runtime não deve ser interpretado isoladamente como ausência de guardas do ARTEX.

## Experiência do usuário e confiabilidade

O editor agora associa o conteúdo carregado à identidade do arquivo selecionado, bloqueia escrita após erro de leitura e mantém pendentes alterações feitas enquanto um save anterior está em andamento. A confirmação cobre troca de seleção dentro da biblioteca; `beforeunload` cobre saída/recarregamento do documento. Navegação interna por outras rotas da aplicação não foi coberta por um bloqueador global e continua como melhoria futura.

Ainda há espaço para extrair o editor, o explorador, o formulário e o painel de permissões em componentes menores; adicionar acesso por teclado ao explorador completo; apresentar alterações pendentes; e distinguir sucesso da criação da skill de falhas parciais ao conceder visibilidade.

## Portabilidade e fidelidade dos testes

A primeira execução nativa encontrou sockets Unix cujo caminho excedia o limite do macOS; o reteste com `TMPDIR=/tmp` passou. Outro teste exigia o alias UDP `127.0.0.2`, indisponível no host, e passou no Linux. O teste agora declara esse pré-requisito em vez de confundir uma limitação do ambiente com um resultado funcional.

Um teste de isolamento root chamava `PrepareExecPrivilege` e o self-test sem o passo intermediário `LockDownKeyDir` que existe no startup real (`cmd/artex/main.go`). O teste foi alinhado à sequência real; a verificação de propriedade e modo dos arquivos permanece antes desse passo, preservando o objetivo original. Não se alterou a implementação de permissões em produção por causa dessa divergência do teste.

Na montagem inicial da validação Linux, o contêiner de processos compartilhou o ambiente do PostgreSQL descartável, que entrou em recovery. Os casos afetados foram invalidados e retestados; o ambiente final usa namespaces de processos separados, Python disponível para os testes que o exigem e autenticação SCRAM também em TCP loopback. Não houve uso do banco operacional nem alteração de seus dados. Os resultados das tentativas iniciais não são apresentados como aprovação da suíte.

## Verificações e evidências

Os resultados consolidados, incluindo contagens e limitações, estão em [RESULTADOS.json](RESULTADOS.json).

| Verificação final | Resultado |
| --- | --- |
| Web | 17 suítes, 121 testes aprovados; build estático e TypeScript aprovados. |
| Go nativo, sem banco | 2.996 testes/subtestes aprovados e 770 ignorados por ambiente; 25 pacotes aprovados e quatro sem testes. |
| Servidor Linux com PostgreSQL | 1.261 testes/subtestes aprovados, zero falhas e três ignorados (helper, cenário sem root e revisão de contexto ao vivo). |
| Race detector | Quatro pacotes aprovados: agent, intercept, guard e sandbox; limites da execução nativa registrados no JSON. |
| Navegador | Duas baterias aprovadas com APIs simuladas, incluindo regressão antes/depois do editor. |
| Dependências | npm: 20 pacotes sinalizados antes, zero depois; produção já estava em zero. govulncheck final em Go 1.26.12 sem diagnósticos de módulo/pacote. |
| Build Go | Linux arm64 e binário com interface incorporada aprovados; imagens operacionais completas não foram construídas. |
| Outros | go vet, Gitleaks das alterações, diff check, links e preservação de licença/manual aprovados. |

As contagens incluem testes e subtestes e não devem ser somadas como casos únicos entre plataformas. A execução integrada inicial dos pacotes agent/db e os incidentes de ambiente estão separados dos resultados finais do servidor no JSON.
 As verificações cobrem:

- As 17 suítes de testes web existentes, build estático e TypeScript.
- Reprodução antes/depois do editor: falha de leitura, retry, cancelar/confirmar navegação, edição durante save e destino/payload da escrita.
- Busca, XSS inerte, troca rápida de arquivos, responsividade 390/1440px e recuperação de erro com APIs simuladas.
- Testes Go, verificações de corrida e integração PostgreSQL em banco descartável separado da instalação.
- `go vet`, auditoria npm e `govulncheck` com distinção entre ferramenta instalada e versão de compilação corrigida.
- Verificação dos digests das imagens Go e suporte linux/amd64 e linux/arm64.

Os testes de navegador desta etapa usam APIs simuladas e não executam alvos, modelos ou ferramentas ofensivas reais. O scanner de dependências depende da base de avisos disponível no momento; ausência de alertas não equivale a ausência de falhas.

## Plano de evolução

1. **Consolidar segurança e distribuição:** CI própria sem bots de postagem nem publicação no upstream; política de atualização de dependências; releases e artefatos Polypus Labs; backup/restauração documentados e exercitados.
2. **Definir modelo de acesso e orçamento:** decidir se haverá múltiplos operadores/clientes; implementar autorização por recurso se necessário; presets de gasto/concorrência; trilha de alterações administrativas.
3. **Completar a experiência Polypus Labs:** pt-BR, identidade e versão da interface, diagnóstico inicial do ambiente, estados de erro uniformes e formulário de agentes mais explícito.
4. **Medir antes de otimizar agentes:** conjunto de tarefas sintéticas reproduzíveis, critérios de evidência e conclusão, taxa de retrabalho, custo por tarefa e avaliação de resistência a conteúdo hostil. Evitar aumentar concorrência sem medir qualidade e limites.
5. **Reduzir custo de manutenção:** divisão incremental dos módulos, testes de contrato da API, controle de concorrência do editor e melhoria das consultas de visibilidade.

## Limites da entrega

Não houve benchmark de carga, restauração completa, auditoria independente, validação de todos os modelos/MCPs, comprovação de isolamento entre tenants, build integral das imagens de execução ou testes destrutivos. O teste de encerramento local de daemons foi executado em Linux isolado; ele não equivale a validar todo o isolamento do runner nem habilita a mesma garantia no runtime local do macOS. A instalação operacional existente não foi reiniciada nem atualizada por esta auditoria; a entrega é de código, documentação e evidências no repositório.

## Referências verificadas

- [GO-2026-7051: consumo de CPU em IDNA](https://pkg.go.dev/vuln/GO-2026-7051), com correção em Go 1.26.12/1.27.5 e x/net 0.64.0.
- [GO-2026-6859: corrida em MaxBytesReader](https://pkg.go.dev/vuln/GO-2026-6859), importante para distinguir o host Go 1.27.2 da linha 1.26.11 já corrigida para esse aviso específico.
- [cross-spawn: injeção em comandos batch no Windows](https://github.com/advisories/GHSA-ghv9-86vm-4v8m).
- [proxy-addr: confiança incorreta em sub-redes IPv6](https://github.com/advisories/GHSA-jqcg-44mw-7w3h).

Os avisos npm pertenciam à cadeia de desenvolvimento observada; não foi demonstrado que seus caminhos vulneráveis eram alcançáveis pela aplicação em produção.
