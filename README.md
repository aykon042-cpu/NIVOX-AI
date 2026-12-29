# NIVOX AI

Assistente web responsivo para rodar no Android com Termux. O navegador conversa com um servidor Node.js; as chaves dos provedores ficam somente no servidor.

## Recursos

- Interface de chat adaptada para celular.
- Alternância entre OpenAI e Claude.
- Adaptador para motor local compatível com a API OpenAI (por exemplo, llama.cpp server).
- Seletor de modelos configuráveis por provedor.
- Instrução personalizada para orientar as respostas, salva localmente no navegador.
- Histórico da conversa mantido na sessão atual.
- Validação de modelos no servidor, limite de requisição e tempo máximo de resposta.

## Requisitos

- Node.js 18 ou superior.
- Uma chave de API válida para provedores online, ou um motor local compatível iniciado no próprio aparelho.
- O uso de APIs online pode ter custo e não está necessariamente incluído numa assinatura de chatbot.

## Instalar e executar no Termux

```sh
pkg update
pkg install nodejs-lts git
git clone https://github.com/aykon042-cpu/NIVOX-AI.git
cd NIVOX-AI
npm install
cp .env.example .env
npm start
```

Depois abra no navegador: http://127.0.0.1:3000

Se o projeto já estiver clonado, entre na pasta e execute `git pull` antes de iniciar.

## Modo local

O NIVOX agora possui um adaptador para servidores locais que implementam a rota OpenAI-compatible `/v1/chat/completions`, como o servidor do llama.cpp.

No arquivo `.env`, configure:

```env
LOCAL_AI_URL=http://127.0.0.1:8080/v1/chat/completions
LOCAL_AI_MODEL=nome-do-modelo-carregado
```

O motor local precisa estar instalado e executando separadamente na porta configurada. O NIVOX não baixa nem instala o modelo automaticamente. O endereço é limitado a localhost/loopback por segurança. Enquanto o motor não estiver ativo, selecionar o modo local não produzirá respostas.

**Importante:** isso não integra diretamente as bibliotecas LiteRT-LM do APK Ultron. É uma primeira integração independente, baseada em uma API local compatível. Uma integração nativa LiteRT-LM exigiria um componente Android nativo e um modelo compatível.

## Configurar provedores online

Edite o arquivo `.env` no próprio Termux. Preencha somente as credenciais que você já possui:

- `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_MODELS`.
- `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ANTHROPIC_MODELS`.
- `LOCAL_AI_URL`, `LOCAL_AI_MODEL`, `LOCAL_AI_MODELS` para motor local.
- `PORT` para a porta do NIVOX (padrão 3000).

Nunca publique o arquivo `.env`, nunca coloque chaves no código do navegador e nunca cole suas chaves em conversas. O `.gitignore` exclui `.env` do Git.

## Limitações atuais

- Ainda não inclui autenticação de usuários nem banco de dados.
- O histórico fica apenas na sessão atual do navegador.
- Os modelos online dependem da API e das permissões da conta.
- O modo local depende de um servidor de inferência instalado e iniciado separadamente.
- O servidor NIVOX escuta somente em `127.0.0.1`, para uso local no aparelho.
