# Guia de Deploy - Hostinger (Node.js)

Este projeto é uma aplicação **Next.js** que utiliza recursos de servidor (SSR, API Routes e Middleware). Por isso, ele **não pode** ser apenas copiado como arquivos HTML simples. Você precisa de um ambiente que suporte **Node.js**.

A Hostinger oferece suporte a Node.js na maioria dos planos (VPS ou Compartilhada via hPanel).

## Opção Recomendada (Grátis): Vercel

A melhor opção gratuita para hospedar Next.js é a **Vercel** (criadora do Next.js). Ela suporta nativamente tudo o que fizemos (Login, API, Middleware) sem precisar configurar servidor.

### Como fazer o deploy na Vercel:

1.  **Crie uma conta no GitHub** (se não tiver).
2.  **Suba seu código para o GitHub:**
    *   Crie um repositório novo no GitHub.
    *   No seu computador, rode:
        ```bash
        git init
        git add .
        git commit -m "Meu dashboard"
        git branch -M main
        git remote add origin SEU_LINK_DO_GITHUB
        git push -u origin main
        ```
3.  **Conecte na Vercel:**
    *   Acesse [vercel.com](https://vercel.com) e faça login com o GitHub.
    *   Clique em **"Add New..."** -> **"Project"**.
    *   Selecione o repositório que você acabou de criar.
    *   Em **Environment Variables**, adicione as variáveis do seu arquivo `.env.local`:
        *   `NEXT_PUBLIC_META_ACCESS_TOKEN`
        *   `NEXT_PUBLIC_META_AD_ACCOUNT_ID`
        *   `META_APP_ID`
        *   `META_APP_SECRET`
    *   Clique em **Deploy**.

Pronto! Seu site estará no ar em minutos com HTTPS e tudo funcionando.

## Outras Opções Gratuitas

### 2. Netlify (Muito parecida com a Vercel)
A Netlify também é excelente para Next.js e tem um plano gratuito generoso.
1.  Suba o código no **GitHub**.
2.  Crie conta na **Netlify**.
3.  Clique em **"Add new site"** -> **"Import an existing project"**.
4.  Conecte o GitHub e escolha o repositório.
5.  Em **"Build settings"**, o comando `npm run build` e diretório `.next` geralmente já vêm preenchidos.
6.  Adicione as variáveis de ambiente (Tokens).
7.  Clique em **Deploy**.

### 3. Render (Para controle total)
A Render permite rodar um servidor Node.js real gratuitamente.
*   **Pró:** É um servidor completo, não apenas "serverless".
*   **Contra:** No plano grátis, o site "dorme" após 15 minutos sem uso e demora uns 30 segundos para acordar (Cold Start).
1.  Crie conta na **Render**.
2.  Clique em **New +** -> **Web Service**.
3.  Conecte o GitHub.
4.  Runtime: **Node**.
5.  Build Command: `npm install && npm run build`.
6.  Start Command: `npm start`.
7.  Adicione as variáveis de ambiente.

---

## Opção 1: Hospedagem Compartilhada (hPanel / cPanel)

**IMPORTANTE:** Como seu site tem sistema de login e proteção de rotas, ele **PRECISA** do Node.js ativado na hospedagem. Se você apenas jogar os arquivos lá como se fosse um site comum, **o login não vai funcionar**.

1.  **Prepare os Arquivos:**
    *   Rode `npm run build` no seu computador.
    *   Crie uma pasta chamada `deploy` no seu computador e copie para dentro dela:
        *   A pasta `.next`
        *   A pasta `public`
        *   O arquivo `package.json`
        *   O arquivo `.env.local` (ou configure as variáveis no painel)
        *   O arquivo `next.config.ts` (ou .js)
        *   O arquivo `middleware.ts`
    *   Compacte essa pasta `deploy` em um arquivo **ZIP**.

2.  **No Gerenciador de Arquivos da Hostinger:**
    *   Acesse a pasta `public_html`.
    *   Se você quiser que o site seja o principal, faça o upload do ZIP **dentro** da `public_html` e extraia os arquivos lá.
    *   A estrutura deve ficar assim:
        ```text
        public_html/
        ├── .next/
        ├── public/
        ├── package.json
        ├── middleware.ts
        └── ...
        ```

3.  **Ative o Node.js (Passo Crucial):**
    *   Volte ao painel principal e procure por **"Node.js App"** ou **"Setup Node.js App"**.
    *   **Node.js Version:** 18 ou superior.
    *   **Application Mode:** Production.
    *   **Application Root:** `public_html` (se você colocou os arquivos direto nela).
    *   **Application Startup File:** `node_modules/next/dist/bin/next`
    *   Clique em **Create**.
    *   Clique em **Install NPM Packages** (Isso vai criar a pasta `node_modules` no servidor).
    *   Depois de instalar, clique em **Start App**.

### "E se eu quiser só copiar os arquivos HTML?" (Static Export)
Se sua hospedagem **não** tem Node.js, você teria que transformar o site em estático.
**PORÉM**, você perderia:
*   ❌ O sistema de Login (Middleware não funciona em estático).
*   ❌ A proteção das rotas.
*   ❌ A API que esconde seu Token do Facebook (ele ficaria exposto).

Por isso, **não recomendo** o método estático para este projeto. Use o método Node.js acima.

4.  **Variáveis de Ambiente:**
    *   Certifique-se de configurar as variáveis do `.env.local` (Tokens do Meta) na seção de variáveis do painel ou criar o arquivo `.env` na raiz do servidor.

## Opção 2: VPS (Recomendado para Performance)

Se você tem um VPS, o processo é mais robusto.

1.  Acesse o servidor via SSH.
2.  Instale o Node.js (v18+).
3.  Clone seu repositório ou suba os arquivos.
4.  Rode `npm install`.
5.  Rode `npm run build`.
6.  Rode `npm start`.
7.  Use um gerenciador de processos como **PM2** para manter o site online:
    *   `npm install -g pm2`
    *   `pm2 start npm --name "meta-ads" -- start`

---

## Resumo: O que copiar?

Não copie apenas os arquivos `.tsx`. O navegador não entende eles.
Você precisa do resultado do comando `npm run build` (a pasta `.next`) e das dependências (`node_modules`) rodando em um servidor Node.js.
