# NIVOX AI

Assistente web responsivo para rodar no Android com Termux. O navegador conversa com um servidor Node.js; as chaves dos provedores ficam somente no servidor.

## Recursos

- Interface de chat adaptada para celular.
- Alternância entre OpenAI e Claude.
- Seletor de modelos configuráveis por provedor.
- Instrução personalizada para orientar as respostas, salva localmente no navegador.
- Histórico da conversa mantido na sessão atual.
- Chaves de API lidas pelo servidor a partir de variáveis de ambiente.
- Validação de modelos no servidor, limite de requisição e tempo máximo de resposta.

## Requisitos

- Node.js 18 ou superior.
- Uma chave de API válida de pelo menos um provedor.
- O uso das APIs pode ter custo e não está necessariamente incluído numa assinatura de chatbot.

## Instalar e executar no Termux

No Termux, execute:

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

Se o projeto já estiver clonado, entre na pasta e execute `git pull` antes de iniciar.

## Configurar as APIs

Edite o arquivo `.env` no próprio Termux. Preencha somente as chaves dos provedores que você possui:

- `OPENAI_API_KEY`: chave da API OpenAI.
- `OPENAI_MODEL`: modelo padrão da OpenAI.
- `OPENAI_MODELS`: lista opcional de modelos OpenAI separados por vírgula.
- `ANTHROPIC_API_KEY`: chave da API Anthropic.
- `ANTHROPIC_MODEL`: modelo padrão Claude.
- `ANTHROPIC_MODELS`: lista opcional de modelos Claude separados por vírgula.
- `PORT`: porta local (padrão 3000).

Exemplo de lista, usando somente identificadores de modelos que estejam liberados na sua conta:

```env
OPENAI_MODELS=model-id-1,model-id-2
ANTHROPIC_MODELS=model-id-3,model-id-4
```

Se as listas opcionais ficarem vazias, o NIVOX oferece apenas o modelo definido em `OPENAI_MODEL` ou `ANTHROPIC_MODEL`.

**Segurança:** nunca publique o arquivo `.env`, nunca coloque chaves no código do navegador e nunca cole suas chaves em conversas. O `.gitignore` exclui `.env` do Git.

## Personalização

Abra “Personalizar comportamento” no chat e escreva uma instrução, por exemplo: “Responda em português, seja direto e explique os passos”. A instrução fica salva no armazenamento local do navegador e é enviada à API junto com a conversa.

## Limitações atuais

- Ainda não inclui autenticação de usuários nem banco de dados.
- O histórico fica apenas na sessão atual do navegador.
- Os modelos disponíveis dependem da API, da conta e da lista configurada no `.env`.
- O servidor escuta somente em `127.0.0.1`, para uso local no aparelho.
- Não há roteamento automático entre provedores.
