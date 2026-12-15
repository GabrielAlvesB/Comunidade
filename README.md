# Hora de Codar — Comunidade de Alunos (demo)

Demo funcional da comunidade de alunos da escola de programação **Hora de Codar**: área do aluno (assuntos, fórum, desafios, ranking, eventos, conquistas, perfil) e painel administrativo completo. Todos os dados são **mockados** e persistidos no `localStorage` do navegador — mas o código está organizado como se fosse para produção, com uma camada de serviços pronta para ser trocada por um banco real.

## Stack

- **Next.js 16** (App Router, Turbopack, Cache Components) + **TypeScript**
- **Tailwind CSS v4** + **shadcn/ui** (Radix) + **lucide-react**
- **Recharts** via `shadcn/chart` · **sonner** (toasts) · **next-themes** (dark padrão)
- **Motion** (animações) · **Zustand** + `persist` + `immer` (estado/“banco” local)
- **react-hook-form** + **zod** (validação com mensagens em pt-BR)
- **TanStack Table v8** · **dnd-kit** · **react-day-picker** · **react-easy-crop** · **canvas-confetti** · **date-fns**

## Como rodar

Pré-requisitos: Node.js 20.9+ e npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

Outros scripts:

```bash
npm run build && npm start   # build de produção
npm run lint
```

## Login e troca de papel

A autenticação é fake. Na tela `/login`:

- **Entrar como Aluno** → Gabriel Martins (`@gabriel.dev`)
- **Entrar como Admin** → Marina Costa (`@marina.admin`)

Depois de logado, abra o **menu do avatar** (canto superior direito) → **Alternar papel (demo)** para trocar entre aluno e admin sem sair. Nesse mesmo menu, **Restaurar dados da demo** volta tudo ao estado inicial (as mudanças ficam salvas no `localStorage` entre recarregamentos).

O papel também é espelhado num cookie (`hdc_role`) para que o `proxy.ts` (o antigo *middleware* no Next 16) proteja as rotas: sem sessão → `/login`; aluno acessando `/admin` → volta para a Home com aviso.

> Dica: faça uma mudança como admin (ex.: criar um banner, enviar um comunicado, fechar um assunto) e troque para aluno — ela aparece na hora.

## Telas

| Área | Rotas |
| --- | --- |
| Aluno | `/` (Home), `/assuntos`, `/assuntos/[slug]`, `/assuntos/[slug]/posts/[postId]`, `/desafios`, `/vip`, `/ranking`, `/eventos`, `/conquistas`, `/perfil`, `/u/[username]`, `/planos`, `/assinatura` |
| Admin | `/admin` (dashboard), `/admin/monetizacao`, `/admin/usuarios`, `/admin/banners`, `/admin/assuntos`, `/admin/moderacao`, `/admin/desafios-eventos`, `/admin/comunicados`, `/admin/auditoria` |

Atalhos: **Ctrl/⌘ + K** abre a busca global (assuntos, posts, pessoas e páginas).

## Monetização

| Plano | Preço | O que libera |
| --- | --- | --- |
| **Gratuito** | R$ 0 | Assuntos abertos, lives, ranking, conquistas e certificados no perfil |
| **Pro** | R$ 29,90/mês ou R$ 299/ano | **Desafios** (e conquistas sazonais), assuntos Pro, workshops, 10% off em avulsos, selo Pro |
| **VIP** | R$ 49,90/mês ou R$ 499/ano | Tudo do Pro + **Área VIP** (chat entre membros com a equipe), mentorias em grupo, 15% off |
| **Elite** | R$ 79,90/mês ou R$ 799/ano | Tudo do VIP + área Elite, simulações de entrevista, 20% off, selo Elite |

- **Acesso por conteúdo:** cada assunto, evento e desafio tem um `access: { minPlan, price, purchaseOnly? }`. `minPlan` define o plano mínimo; `price` (opcional) permite **compra avulsa**. Com `purchaseOnly`, o conteúdo é **pago avulso para todos** (ex.: pré-lançamento de curso com valor simbólico), independente do plano. O admin define isso nos formulários (Gratuito / Pago / Incluído em plano).
- **Regras (`lib/access.ts`):** quem tem o plano mínimo acessa. Também acessa quem comprou avulso, quem resgatou um **código de acesso**, quem modera o assunto e, em eventos, quem já se inscreveu. Admins têm acesso total. **Desafios exigem Pro ou superior** e não são vendidos avulsos. Ao cancelar, o acesso continua até o fim do período pago.
- **Assinar × fazer upgrade:** quem é Gratuito assina direto em `/planos`. Depois de assinar, o link "Planos"/"Seja Pro" some da navbar e **não existe upgrade direto**: para subir de plano (ex.: Pro → Elite) é preciso uma **promoção de upgrade criada pelo admin** (`/admin/monetizacao` → Promoções de upgrade). Não há código para digitar: cada promoção ativa vira um **banner dentro da Área VIP** (`/vip`) para os planos escolhidos. Quem é Pro vê o banner na entrada da Área VIP; quem é VIP vê acima do chat. Basta clicar em **Aproveitar** e pagar a 1ª cobrança com desconto. Sem promoção ativa, não há upgrade.
- **Códigos de acesso:** em `/admin/assuntos` → menu do assunto pago → **Códigos de acesso**. Gere vários de uma vez (usos por código, validade, observação) ou um código personalizado. O aluno digita no paywall do assunto.
- **Aplicação no "backend":** `lib/services/access-guard.ts` bloqueia entrar no assunto, publicar, se inscrever no evento ou participar do desafio. Em assuntos bloqueados, os serviços devolvem só uma prévia do post (título + começo do texto).
- **Telas:** `/planos` (preços mensal/anual, comparação, avulsos, FAQ), `/assinatura` (plano, cancelar/reativar, compras, histórico), paywall nos assuntos/posts, botões "Comprar"/"Desbloquear" em eventos e desafios, checkout simulado (Pix/cartão/boleto) e selo Pro/Elite no perfil.
- **Admin `/admin/monetizacao`:** MRR, assinantes, ARPU, churn, receita por mês, conteúdos avulsos mais vendidos, editor de planos (preços, benefícios, destaque), **promoções de upgrade** (com prévia do banner, desconto, quem vê, prazo e vagas) e pedidos com estorno. Na tabela de usuários dá para conceder plano de cortesia.
- **XP e ranking não são vendidos:** o plano libera conteúdo, não pontos.

**Para produção:** troque `billingService.subscribe/purchaseItem` por um checkout de provedor (Stripe, Mercado Pago, Pagar.me, Asaas...). A assinatura e os pedidos devem ser gravados pelo **webhook** do provedor, nunca pelo cliente. Depois, use `checkAccess` no servidor (Server Actions/RLS) antes de devolver conteúdo pago.

> Demo: o aluno Gabriel começa no plano **Pro** (por isso não vê "Planos" na navbar) e já comprou o workshop de Docker avulso.

### Para testar

- **Upgrade por promoção:** entre como aluno (Pro) e abra `/vip`. Os banners "Elite pela metade do preço" (50% off) e "Convite para o VIP" (30% off) aparecem no topo; clique em **Aproveitar**. Como admin, crie, pause ou edite promoções em `/admin/monetizacao` → **Promoções de upgrade** e veja o banner mudar na Área VIP.
- **Código de acesso de assunto pago:** `FULLSTACK-BETA` em `/assuntos/formacao-full-stack` → "Tenho um código de acesso" libera o assunto sem pagar.
## Comunidade: novidades

- **Área VIP (`/vip`):** visual premium em três abas, sincronizadas com `?aba=destaques|chat|beneficios`.
  - **Topo:** saudação, números da comunidade VIP e um cartão de membro (VIP azul, Elite dourado) que inclina com o mouse.
  - **Destaques:** carrossel "Exclusivo para você" com autoplay, pausa e setas, filtrável por tipo. A linha do tempo "Em breve" tem contagem regressiva e o botão **Me avise**.
  - **Chat:** canais #geral, #carreira e #vagas. Dá para responder citando e apagar a própria mensagem. Admins respondem com o selo **Equipe** e moderam (o que apagam fica na auditoria).
  - **Benefícios:** o que o plano inclui e o que só o Elite tem.
  - **Destaques por plano:** cada destaque vale para **só VIP**, **só Elite** ou **os dois**. Assim, membros VIP e Elite veem banners diferentes. O admin vê tudo e pode usar **Ver como** (Membro VIP / Membro Elite).
  - **Quem não é membro:** vê uma página bloqueada com a prévia do que está chegando e os banners de promoção.
- **Admin → Área VIP (`/admin/area-vip`):** cria, edita, fixa, oculta e exclui destaques. O formulário tem prévia ao vivo do banner, escolha de público, tipo, capa, data e botão. Também mostra quantos membros pediram aviso.
- **Dashboard do admin (`/admin`):**
  - saudação e atalhos;
  - KPIs com variação e minigráfico de 12 meses (alunos, ativos hoje, assinantes, MRR, posts);
  - **Precisa da sua atenção**: denúncias, dúvidas prestes a encerrar, promoções terminando, desafios e eventos próximos;
  - novos alunos (6 ou 12 meses), assinantes por plano, nível dos alunos;
  - painel da Área VIP, assuntos mais movimentados e atividade recente.
- **Desafios completos:** o admin cria com descrição, forma de entrega, funcionamento (regras, prazos, critérios), restrições, até 4 **imagens de exemplo** (upload, redimensionadas) e, no mesmo formulário, uma **conquista opcional** (nome, ícone, cor e prévia) que é desbloqueada ao concluir. Desafios podem ter **temporada** (ex.: "Natal 2026"), e as conquistas sazonais ganham seção própria em `/conquistas`.
- **Encerramento automático:** toda discussão fica **3 dias** aberta desde a última interação (post, resposta, curtida, melhor resposta). Sem interação, ela é encerrada automaticamente (sem moderação) e o autor é notificado. A página mostra quando a discussão vai fechar. Moderadores e admins ainda podem encerrar e reabrir. Na demo, um "job" (`hooks/use-inactivity-job.ts`) roda ao abrir o app e a cada minuto; em produção isso é um cron no servidor (ex.: `pg_cron` ou Vercel Cron chamando `closeInactivePosts`).
- **Certificados:** em `/perfil` → **Importar do Hora de Codar** (busca os certificados emitidos para a conta ou valida por código `HDC-AAAA-XXXX-XXXX`). Eles aparecem no perfil público `/u/[username]` com uma prévia em estilo diploma.

## Arquitetura

```
app/
  (auth)/login         tela de login fake
  (app)/...            área do aluno (layout com sidebar/header/bottom nav)
  admin/...            painel administrativo
components/
  ui/                  componentes shadcn/ui
  layout/ brand/ shared/
  home/ topics/ challenges/ events/ ranking/ badges/ profile/ promotions/ admin/
lib/
  mock/                types.ts + seed de cada entidade (usuários, promoções, assuntos, posts...)
  store/               Zustand: db-store (o "banco" persistido), ui-store, cookie de sessão
  services/            funções assíncronas por domínio (userService, topicService...)
  gamification.ts      níveis/XP · labels.ts · dates.ts · celebrate.ts · image.ts
hooks/                 useQuery, useAction, useCurrentUser, useStoreReady, useCountdown...
proxy.ts               proteção de rotas por papel
```

Fluxo de dados:

1. **`lib/mock`** gera o seed (`createSeedDatabase`) na primeira visita.
2. **`lib/store/db-store.ts`** guarda esse “banco” no Zustand com `persist` (localStorage).
3. **`lib/services/*`** é a única camada que lê/escreve dados. Cada função é `async`, simula latência (`simulateLatency`), valida permissões (`requireCurrentUser`, `requireAdmin`), aplica regras de negócio (XP, conquistas, auditoria) e lança `ServiceError` com mensagens amigáveis.
4. **Componentes** usam `useQuery(key, fetcher)` para ler (com skeleton no primeiro carregamento e revalidação automática quando o banco muda) e `useAction()` para escrever (estado de *pending* + toast de sucesso/erro).

Os componentes **nunca** importam o store para escrever — só os serviços fazem isso.

## Trocando os mocks por um banco real (Supabase / Prisma)

Como toda a leitura e escrita passa por `lib/services`, a troca é localizada:

1. **Modele as tabelas** a partir de `lib/mock/types.ts` (User, Topic, Post, Reply, Challenge, Submission, CommunityEvent, Promotion, Badge, AppNotification, Report, Activity, AuditLog, Coupon, AccessCode, ChatMessage, Certificate). Para o chat VIP em tempo real, use Supabase Realtime, Pusher ou Ably no lugar do `useQuery`. Relações N:N viram tabelas de junção (ex.: `topic_members`, `post_likes`, `event_attendees`).
2. **Rode o seed** adaptando `createSeedDatabase()` para inserir no banco (ex.: `prisma/seed.ts`).
3. **Reescreva cada serviço** mantendo a mesma assinatura. Exemplo:

   ```ts
   // antes (mock)
   export async function joinTopic(topicId: string) {
     await simulateLatency()
     return write((db) => { /* ... */ })
   }

   // depois (Server Action + Prisma)
   "use server"
   export async function joinTopic(topicId: string) {
     const user = await requireSession()
     await prisma.topicMember.create({ data: { topicId, userId: user.id } })
     revalidateTag(`topic:${topicId}`)
   }
   ```

   Com Supabase, o equivalente seria `supabase.from("topic_members").insert(...)` + políticas RLS no lugar de `requireAdmin`.
4. **Autenticação:** substitua `lib/services/auth.ts` e o cookie `hdc_role` por Auth.js, Supabase Auth ou Clerk; o `proxy.ts` passa a ler a sessão real.
5. **Leitura:** `useQuery` pode ser trocado por TanStack Query/SWR, ou as páginas podem virar Server Components buscando dados direto (aproveitando Cache Components com `"use cache"`).
6. **Uploads:** avatar e banner hoje viram base64 (`lib/image.ts`); em produção envie para um storage (Supabase Storage, S3, UploadThing) e salve só a URL.

## Observações

- Imagens são gradientes da marca ou placeholders — nenhuma marca real é usada.
- Código e identificadores em inglês; interface em português do Brasil.
- Acessibilidade: navegação por teclado, `aria-label` em botões de ícone, foco visível, contraste revisado em claro/escuro e reordenação por teclado (dnd-kit).
