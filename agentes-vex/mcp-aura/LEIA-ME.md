# mcp-aura — ferramentas do AURA OS para a Serena (agente 11)

Servidor MCP só de leitura, separado do `mcp-vex`: outra chave, outro endereço (aurabeaute.com.br).

## Chaves (no arquivo de segredos do Escritório, nunca no git)

```
AURA_TOKEN_ADM=serena_adm_...       # grupo "Aura Beauté - ADM": tudo do Aura OS
AURA_TOKEN_EQUIPE=serena_equipe_... # grupo "Aura | Equipe": só agenda, sem valores
# AURA_API_URL=https://aurabeaute.com.br   (opcional)
```

As duas chaves são geradas no Aura OS em **Configurações › Grupos do WhatsApp › Serena** (só a administração).
A chave aparece uma única vez. Gerar de novo desliga a anterior.

Quem decide o que cada chave enxerga é o próprio Aura OS: a chave da Equipe não recebe valores nem telefone,
e o Aura OS recusa mandar valor em reais no grupo da Equipe.

## Ligar

Em `data/config.json`: `"aura": { "serena": true }`. O `serena.js` lê os dois grupos de minuto em minuto.

## Teste rápido

```
AURA_AGENTE_TOKEN=serena_adm_... node agentes-vex/mcp-aura/servidor.js --teste
```
