# Skills UI — 12/12/2026

Implementado: busca literal por nome/descrição, contador, estados de carregamento/erro com retentativa, layout mobile e descarte de respostas atrasadas do editor/histórico. Sem mudança de APIs ou permissões.

Validação: build estático Next/TypeScript e build Go linux/arm64 embedui concluídos; git diff --check PASS. Biome sem erros, com avisos/informativos de estilo existentes.

QA/Red Team automatizado em scripts/check-skills-ui.cjs: busca sem distinção de caixa, descrição, entrada com metacaracteres literal, troca rápida de arquivos com resposta atrasada, payload HTML/XSS inerte, ausência de overflow em 390/1440px, falha HTTP e retentativa, zero escritas. APIs simuladas. Execução contra assets instalados PASS.

QA real autenticado: 13 skills carregadas, busca funcional, zero exceções JS; GET /api/skills sem sessão e com token inválido = 401. /api/health ok, três serviços running. Sem chamadas LLM, testes de alvos ou CRUD real.

Implantação: imagem local artex-local:0.7.1-skills-ui.1 baseada em ghcr.io/baarai/artex:0.7.1, substitui somente /app/artex por binário recompilado com UI; compose.local.yaml seleciona imagem local. Dados e runner preservados. Imagem oficial anterior permanece disponível; rollback: retirar a linha image adicionada no serviço artex de compose.local.yaml e executar ./artex-local up -d --no-deps artex.

Reexecução: disponibilizar playwright por PLAYWRIGHT_MODULE, opcional CHROMIUM_PATH; ARTEX_UI_BASE=http://127.0.0.1:8787 node scripts/check-skills-ui.cjs. O teste intercepta APIs com mocks e não modifica dados reais.

Limites: sem auditoria integral de backend, sem execução ofensiva, sem testes de envio externo. Alterações permanecem locais, sem publicação remota.
