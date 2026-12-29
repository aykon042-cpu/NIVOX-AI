# NIVOX AI

Assistente web simples, responsivo e preparado para rodar no Android com Termux. O navegador conversa com um servidor Node.js; as chaves dos provedores ficam somente no servidor.

## Recursos iniciais

- Interface de chat adaptada para celular.
- Alternância entre OpenAI e Claude.
- Histórico da conversa mantido na sessão atual do navegador.
- Chaves de API lidas pelo servidor a partir de variáveis de ambiente.
- Endpoint de status para verificar quais provedores estão configurados.

## Requisitos

- Node.js 18 ou superior.
- Uma chave de API válida de pelo menos um provedor. O acesso à API pode ter custo e não é necessariamente incluído numa assinatura de chatbot.

## Rodar no Termux

Na pasta do projeto:

```sh
pkg update
pkg install nodejs-lts git
git clone https://github.com/aykon042-cpu/NIVOX-AI.git
cd NIVOX-AI
npm install
cp .env.example .env
nano .env
npm start
```

Depois abra no navegador do celular: http://127.0.0.1:3000

No arquivo `.env`, preencha somente a chave do provedor que pretende usar. Nunca publique esse arquivo nem cole chaves em conversas. O `.gitignore` já exclui `.env` do Git.

## Variáveis

- `OPENAI_API_KEY`: chave da API OpenAI.
- `OPENAI_MODEL`: modelo OpenAI disponível na sua conta.
- `ANTHROPIC_API_KEY`: chave da API Anthropic.
- `ANTHROPIC_MODEL`: modelo Claude disponível na sua conta.
- `PORT`: porta local (padrão 3000).

## Limitações desta primeira versão

- Não inclui autenticação de usuários; mantenha o servidor acessível apenas no próprio aparelho enquanto estiver em desenvolvimento.
- Não inclui banco de dados nem sincronização entre dispositivos.
- A seleção de modelos depende das permissões e dos modelos liberados em cada conta.
- Não existe roteamento automático entre modelos ainda.
