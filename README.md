# Life Tracker

PWA pessoal para acompanhar horas dedicadas a **leitura**, **jogos**, **estudos** e **atividades físicas**, com metas semanais, cronômetro ao vivo e dashboard de evolução.

## Funcionalidades

- **Livros, jogos e tópicos de estudo:** cadastro, edição, exclusão, progresso, busca por texto, filtros por status e ordenação (com busca automática de livros e capas via Open Library).
- **Atividades físicas:** registro manual de treinos com duração, distância e filtro por modalidade.
- **Registro de tempo e Timer ao vivo:** lançamento manual de sessões com histórico por item, atualização automática de status ao iniciar/concluir e barra flutuante de cronômetro persistida no navegador.
- **Dashboard e metas semanais:** resumo por período (semana, mês e ano), comparativo com o período anterior, metas semanais por categoria, ofensiva de dias seguidos (*streak*) e mapa de calor de 26 semanas.
- **Experiência mobile e temas:** PWA instalável (Android, iOS e Desktop) e alternador de tema claro, escuro ou automático do sistema.

## Stack

- [Next.js 16](https://nextjs.org) (App Router + Cache Components + Turbopack) + TypeScript
- Tailwind CSS v4 + shadcn/ui (Base UI)
- [Supabase](https://supabase.com) (Postgres + Row Level Security + Auth por link mágico)
- Recharts (gráficos)
- PWA instalável (Web App Manifest + Service Worker)
- Deploy: Vercel

## Pré-requisitos

- **Node.js 22.13+** (recomendado Node 22 LTS ou 24 LTS) e **npm**
- Uma conta gratuita no [Supabase](https://supabase.com) *(opcional para apenas explorar a interface — veja abaixo)*

---

## Como rodar na sua máquina

### Opção 1: Testar rápido (sem banco de dados)

Se você quiser apenas explorar a interface, os gráficos, os filtros e o timer, **não é necessário configurar o Supabase**. Sem variáveis de ambiente, o app entra automaticamente em **modo de demonstração** com dados de exemplo (somente leitura):

```bash
git clone https://github.com/marcusberger/life-tracker.git
cd life-tracker
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

---

### Opção 2: Uso completo com seus próprios dados (Supabase)

1. **Clone o repositório e instale as dependências** (caso ainda não tenha feito):
   ```bash
   git clone https://github.com/marcusberger/life-tracker.git
   cd life-tracker
   npm install
   ```

2. **Crie o arquivo `.env.local`** a partir do modelo:
   ```bash
   cp .env.example .env.local
   ```
   *(No Windows PowerShell: `Copy-Item .env.example .env.local`)*

3. **Crie um projeto no [Supabase](https://supabase.com)** e aguarde o banco terminar de provisionar.

4. **Crie as tabelas, views e políticas de segurança (RLS):**
   No menu lateral do Supabase, abra o **SQL Editor**, clique em **New query**, cole o conteúdo integral de cada arquivo abaixo e clique em **Run**, **respeitando esta ordem**:
   1. [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) *(tabelas principais, RLS e views `daily_totals` / `item_totals`)*
   2. [`supabase/migrations/0002_weekly_goals.sql`](supabase/migrations/0002_weekly_goals.sql) *(tabela e RLS de metas semanais)*
   3. [`supabase/migrations/0003_abandoned_status.sql`](supabase/migrations/0003_abandoned_status.sql) *(status `abandonado` nas tabelas de livros, jogos e estudos)*

5. **Copie as chaves do projeto para o `.env.local`:**
   - `NEXT_PUBLIC_SUPABASE_URL`: vá em **Project Settings → Data API** (ou **General**) e copie a **Project URL** base.
     - Formato esperado: `https://seu-projeto.supabase.co`
     - **Importante:** **não** copie a URL com `/rest/v1/` no final.
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: vá em **Project Settings → API Keys** e copie a **Publishable key** (`sb_publishable_...`) — ou, se preferir, a chave `anon` na aba *Legacy API Keys*.
   - `APP_TIMEZONE` *(opcional)*: fuso horário IANA usado para calcular "hoje" e a semana atual no dashboard (padrão: `America/Sao_Paulo`).

6. **Autorize a URL de retorno do login no Supabase:**
   Em **Authentication → URL Configuration**:
   - Confira se **Site URL** está como `http://localhost:3000` (ou sua URL de produção após o deploy).
   - Em **Redirect URLs**, adicione:
     ```text
     http://localhost:3000/auth/callback
     ```
     *(Quando publicar em produção, adicione também `https://<seu-dominio>/auth/callback` nessa lista.)*
   - Clique em **Save**.

7. **Faça seu primeiro login (criação da conta):**
   - Certifique-se de que **Authentication → Sign In / Providers → Allow new users to sign up** está **ativado** para o primeiro acesso *(ou crie seu usuário manualmente em **Authentication → Users → Add user**)*.
   - Inicie (ou **reinicie**, se já estava rodando) o servidor local:
     ```bash
     npm run dev
     ```
   - Acesse [http://localhost:3000](http://localhost:3000), digite seu e-mail e clique no **link mágico** recebido na sua caixa de entrada (verifique também a pasta de spam).

8. **(Recomendado) Trave novos cadastros após criar sua conta:**
   Como o Life Tracker foi pensado para uso pessoal, depois de concluir o primeiro login volte em **Authentication → Sign In / Providers** e **desative** a opção **Allow new users to sign up**. Assim nenhuma outra pessoa poderá criar conta no seu banco, enquanto você continuará entrando normalmente pelo seu e-mail.

---

## Solução de problemas comuns

| Problema | Causa e como resolver |
| --- | --- |
| `Invalid path specified in request URL` ao colocar o e-mail | A `NEXT_PUBLIC_SUPABASE_URL` no `.env.local` está com um caminho extra (ex.: `/rest/v1/`). Deixe apenas `https://<seu-projeto>.supabase.co` (sem barra ou caminho final) e reinicie o `npm run dev`. |
| `Signups not allowed for this instance` no login | A opção **Allow new users to sign up** foi desativada antes de a sua conta existir. Ative-a temporariamente em **Authentication → Sign In / Providers** (ou cadastre seu e-mail em **Authentication → Users → Add user**) e desative depois do primeiro login. |
| O link do e-mail abre o navegador mas não entra na conta | 1) Confira se `http://localhost:3000/auth/callback` está em **Authentication → URL Configuration → Redirect URLs**. 2) Abra o link mágico **no mesmo navegador/dispositivo** em que você solicitou o e-mail (o fluxo PKCE guarda um cookie temporário de verificação no navegador original). |
| O app continua em "Modo de exemplo" mesmo com `.env.local` preenchido | Pare o `npm run dev` (`Ctrl+C`) e rode `npm run dev` novamente para o Next.js carregar as variáveis recém-adicionadas. |

---

## Scripts disponíveis

```bash
npm run dev         # Servidor de desenvolvimento com Turbopack (http://localhost:3000)
npm run build       # Build otimizado de produção (também ativa o Service Worker do PWA)
npm run start       # Inicia o servidor de produção localmente após o build
npm run lint        # Executa a verificação do ESLint
npm test            # Executa a suíte de testes unitários (Vitest)
npm run test:watch  # Executa os testes em modo contínuo (watch)
```

## Estrutura do projeto

```text
public/               ícones do PWA e Service Worker (sw.js)
src/
  app/(app)/          páginas autenticadas (dashboard, livros, jogos, estudos, atividades)
  app/login/          login por link mágico
  app/auth/callback/  troca o código do e-mail por uma sessão autenticada
  app/manifest.ts     Web App Manifest do PWA instalável
  components/         componentes de UI, gráficos, listas filtráveis e formulários
  lib/actions.ts      Server Actions com validação Zod
  lib/data.ts         camada de dados (Supabase ou dados de exemplo)
  lib/stats.ts        cálculos de séries temporais, streak e metas do dashboard
  lib/timer-store.ts  estado persistido do cronômetro ao vivo
  proxy.ts            renova a sessão do Supabase e protege as rotas privadas
supabase/migrations/  schema SQL do banco (tabelas, RLS e views)
```

## Roadmap

- [x] Cadastro de livros, jogos, estudos e atividades manuais com registro de horas
- [x] Dashboard com gráficos, ofensiva diária e metas semanais por categoria
- [x] Timer ao vivo com barra flutuante
- [x] Modo escuro e PWA instalável
- [ ] Integração com Strava (OAuth + sincronização + webhook)
- [ ] Outras integrações (Steam etc.)
