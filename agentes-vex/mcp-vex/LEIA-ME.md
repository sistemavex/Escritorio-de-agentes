# Sistema VEX para os agentes (leitura; CRM com gravação só para a Lola)

Servidor MCP sem dependências que dá aos agentes as ferramentas de **leitura** do Sistema VEX:
`quem_sou`, `decisoes`, `obras`, `rdos`, `atividades`, `pendencias`, `suprimentos`, `custos`, `alertas`, `financeiro`, `crm`
e, só para a chave com a permissão `crm_gravar` (Lola), `crm_gravar`
(contas a pagar, atrasadas, mão de obra estimada da semana, fluxo de caixa 8 semanas e projeção ao término das obras).
Cada agente só enxerga as ferramentas e as obras liberadas na chave dele.

## Como liga
1. No Sistema VEX (Supabase → SQL Editor): rode `X01` e depois `X02`. O X02 mostra as chaves **uma única vez**.
2. Crie a pasta e o arquivo de segredos **fora do repositório**:
   `C:\Users\<você>\.vex-agentes\segredos.env`
   ```
   VEX_TOKEN_01=vexag_...   (Max)
   VEX_TOKEN_04=vexag_...   (Benício)
   VEX_TOKEN_05=vexag_...   (Luíza)
   VEX_TOKEN_06=vexag_...   (Lúcia)
   VEX_TOKEN_07=vexag_...   (Lola — permissões crm e crm_gravar)
   VEX_TOKEN_10=vexag_...   (Bento — AGROVEX, só a Fazenda 2 Irmãos; gerada pelo SQL X06 do Sistema VEX)
   ```
   (Outro caminho: defina a variável de ambiente `VEX_SEGREDOS` com o caminho do arquivo.)
3. Teste uma chave sem o Claude: na pasta `agentes-vex\mcp-vex`, rode
   `set VEX_AGENTE_TOKEN=vexag_...` e depois `node servidor.js --teste`.
4. Reinicie o escritório (`npm start`) e mande um comando rápido, por exemplo `REVISAR OBRAS DO DIA` no agente 04 (Benício).

## Como funciona
- `agente.json` → `integracoes` → `"Sistema VEX": conectado true` liga o servidor para aquele agente.
- `integracoes.js` (raiz) passa ao Claude Code `--mcp-config` (só o servidor `vex`), `--strict-mcp-config`
  e `--allowedTools mcp__vex`. A chave vai pelo ambiente (`${VEX_TOKEN_NN}`), nunca pela linha de comando.
- Vale nos dois modos (Investigar e Resolver) e na reunião, porque as ferramentas só leem.
- Trocar uma chave: rode o X02 de novo (todas mudam) ou `select vex_agente_criar_token('04-coordenador-obras', array['obras','rdos'])` para uma só.
- Desligar um agente: `conectado: false` no agente.json, ou no banco `update agente_tokens set ativo=false where agente='...'`.
- Cada consulta fica registrada no Sistema VEX (tabela `agente_acessos`).

## Segurança
- Nunca coloque chave no repositório (ele é público), no CLAUDE.md, no agente.json ou no sistemas.json.
- As chaves são só de leitura, menos a da Lola, que grava SÓ no CRM (`POST /api/agentes/crm`): nunca apaga, nunca marca ganho/perdido, nunca troca dado gravado e não duplica contato. Cada gravação fica em `agente_acessos` como `crm:gravar`.
- Chave da Lola: `select vex_agente_criar_token('07-comercial-contratos', array['crm','crm_gravar'], null, '<id da construtora>')` (mostra a chave uma vez).

## Bento (agente 10 — AGROVEX)
- Chave própria, presa à conta AGROVEX da Fazenda 2 Irmãos (SQL `X06_agente_bento.sql` do Sistema VEX, mostra a chave uma vez):
  ferramentas `rebanho`, `leite`, `trato`, `equipe`, `tarefas`, `estoque`, `lavoura` — tudo SEM valores em reais.
  Não enxerga obras, custos, financeiro nem o grupo VEX Pendências.
- Quem lê o grupo da fazenda e responde é o `bento.js` (raiz do escritório), não o `perguntas.js`:
  lê `GET /api/agentes/grupo` com a chave do Bento (só o grupo ligado à propriedade) e responde por
  `POST /api/agentes/responder` — o Sistema VEX recusa texto com "R$"/"reais" e só manda para o grupo da fazenda.
- Liga com `"agrovex": { "bento": true }` em `data/config.json`. Fica fora da reunião semanal e do grupo dos agentes.
