# KRATOS AI

Assistente web responsivo para Android/Termux. O navegador conversa com um servidor Node.js; as chaves dos provedores ficam somente no servidor.

## Estado atual

- Chat web responsivo.
- Integração com APIs OpenAI e Anthropic (Claude).
- Modelos configuráveis por provedor.
- Instrução personalizada salva localmente no navegador.
- Histórico de conversa mantido na sessão atual.
- Laboratório de análise estrutural de APKs autorizados em `/lab.html`.
- Chaves de API mantidas no servidor por variáveis de ambiente.

## Requisitos

- Node.js 18 ou superior.
- Chave de API válida de pelo menos um provedor.
- O uso das APIs pode ter custo e depende da conta do provedor.

## Instalar e executar no Termux

```sh
pkg update
pkg install nodejs-lts git
git clone -b kratos-core https://github.com/aykon042-cpu/NIVOX-AI.git KRATOS
cd KRATOS
npm install
cp .env.example .env
nano .env
npm start
```

Abra no navegador: http://127.0.0.1:3000

## Configuração

Edite `.env` no próprio aparelho. Preencha somente as chaves que você possui:

- `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_MODELS`
- `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `ANTHROPIC_MODELS`
- `PORT` (padrão: 3000)

Nunca publique o arquivo `.env`, nem coloque chaves no código do navegador ou em conversas.

## Arquitetura e integração do Ultron

O KRATOS atual é um servidor Node.js com interface web. Os módulos Android do Ultron (Kotlin, Tauri, Rust e LiteRT-LM) não podem ser copiados diretamente para este servidor: precisam de uma camada Android nativa e de um projeto de compilação Android compatível.

A integração será feita por etapas, preservando o chat existente:
1. Separar a lógica de conversa e os adaptadores de provedores no backend.
2. Definir uma interface de adaptador local compatível com o formato de mensagens do KRATOS.
3. Implementar a ponte Android nativa para LiteRT-LM/Gemma quando houver um ambiente de compilação Android disponível.
4. Adicionar voz e outros recursos Android somente com permissões explícitas e controles visíveis.

Nenhum modelo local é baixado ou executado nesta etapa. O laboratório de APK apenas inspeciona a estrutura dos arquivos; não executa APKs nem extrai credenciais.

## Limitações atuais

- Sem autenticação de usuários ou banco de dados.
- Histórico mantido apenas na sessão atual do navegador.
- Provedores e modelos dependem das chaves e permissões configuradas.
- O servidor escuta em `127.0.0.1`, para uso local no aparelho.
- A integração nativa LiteRT-LM/Gemma ainda não está implementada.
