# Fechou! 
### Sistema de Gestão Financeira e Relatórios para Equipes de Missão e Testemunho 

O **Fechou!** é uma plataforma web completa desenvolvida para **equipes missionárias e de testemunho da igreja** que viajam para diversos países (Caribe, América Latina, Europa, África e Ásia). 

O sistema organiza o processo de captação de recursos (*"restauração material"*), controle do orçamento da estadia por pessoa/dia na moeda do país, alerta e contagem regressiva para a compra das passagens de retorno ao Brasil, diário de testemunho voluntário por integrante e relatórios automatizados com Inteligência Artificial.

## Principais Funcionalidades

- **Onboarding e Configuração da Missão em 3 Passos**:

  1. Nome da equipe, área de atuação (país com bandeira) e lista de integrantes.
  2. Orçamento da estadia (diária por pessoa na moeda local x dias de permanência), data de chegada e controle da passagem de volta.
  3. Gastos operacionais iniciais de viagem (alimentação, transporte, moradia, etc.).
     
- **Cálculo Automático da Meta de Arrecadação por Integrante**:

  - Exibe os valores na **moeda local do país de missão** (ex: `XCD`, `DOP`, `EUR`, `USD`, etc.) e a conversão equivalente em **Reais (R$)** em tempo real.
  - Recálculo dinâmico da meta individual e do orçamento total da equipe.
  - Metas pessoais independentes por integrante, com cálculo por período ou valor total, reserva atual, percentual e tendência desde a última atualização.
  
- **Aviso de Passagem de Volta ao Brasil**:

  - Banner proeminente na Visão Geral informando o valor por pessoa e a **contagem regressiva de dias até a data limite de compra da passagem**.
  
- **Suporte Multilíngue (5 Idiomas)**:

  - 🇧🇷 Português (Brasil) · 🇺🇸 English · 🇪🇸 Español · 🇯🇵 日本語 · 🇰🇷 한국어.
  - Modal interativo de escolha no primeiro login e seletor no cabeçalho.
  
- **Relatório Diário de Atividade Voluntária e Testemunho**:

  - Registro de atividades por integrante da equipe com acompanhamento do acumulado mensal.
  
- **Assistente Virtual de IA (Groq / Llama 3.3 70B com Function Calling)**:

  - Chat flutuante disponível em todas as telas autenticadas, com histórico, renomeação de conversas e respostas no idioma selecionado.
  - Registra lançamentos, consulta metas, preenche relatórios e atualiza reservas individuais por linguagem natural.
  
- **Exportação de Relatórios em PDF**:

  - Geração instantânea de relatórios financeiros e de testemunho formatados para impressão ou envio.

## 🗺️ Navegação da Aplicação

- **`/dashboard` — Visão Geral**: Alerta da passagem de volta, barra visual de progresso (`% Arrecadado`), entradas x gastos previstos, integrantes da equipe e modal de edição rápida dos dados da missão (`EditMissionDialog`).
- **`/relatorios` — Relatórios Financeiros**: Filtros por período (diário, semanal, mensal, personalizado) com gráfico comparativo e exportação em PDF.
- **`/relatorio-diario` — Relatório Diário**: Formulário para registro de atividades voluntárias de testemunho.
- **`/assistente` — Assistente de IA**: Chatbot estilo ChatGPT com histórico de múltiplas conversas agrupadas por data na barra lateral.
- **`/configuracoes` — Perfil, Equipe e Metas**: Edição de dados pessoais/da equipe e acompanhamento da preparação financeira individual.


## 💻 Stack Tecnológica

- **Framework**: Next.js 16 (App Router + Turbopack) + React 19 + TypeScript.
- **Estilização**: Tailwind CSS v4 (Tema Escuro Glassmorphism + Shadcn/UI).
- **Banco de Dados & Autenticação**: Supabase (PostgreSQL com RLS + Client/Server Auth via SSR).
- **Inteligência Artificial**: Groq API (`llama-3.3-70b-versatile`) com ferramentas/Function Calling.
- **Câmbio & Moedas**: Frankfurter API + Câmbio Fallback CDN em tempo real.
- **Ícones**: `lucide-react`.


## 🚀 Como Rodar Localmente

### Requisitos Previa
- Node.js 20+ ou Bun.
- Projeto configurado no Supabase.
- Chave de API da GroqCloud.

### Passo a Passo

```bash
# 1. Clonar o repositório e instalar dependências
npm install # ou bun install

# 2. Configurar as variáveis de ambiente
cp .env.example .env.local

# 3. Iniciar o servidor de desenvolvimento
npm run dev # ou bun dev
```

### Variáveis de Ambiente (`.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anonima
GROQ_API_KEY=gsk_sua_chave_groq
GROQ_MODEL=llama-3.3-70b-versatile
```

## 📋 Estrutura do Banco de Dados (Supabase SQL)

As migrações SQL estão localizadas na pasta `supabase/migrations/`:
1. `equipe_missao`: Configurações gerais da equipe, diária, dias de missão, moeda e passagem de volta.
2. `integrantes_equipe`: Cadastro dos membros da equipe de missão.
3. `relatorios_testemunho`: Registros diários de atividades voluntárias por integrante.
4. `conversas_chat` & `mensagens_chat`: Sessões e mensagens do assistente virtual de IA.
5. `perfis`: Perfil do usuário com onboarding e preferência de idioma (`idioma`).
6. `receitas`, `gastos_avulsos`, `despesas_recorrentes`: Transações financeiras da missão.
7. `metas_integrantes`: Metas financeiras pessoais, reserva atual e tendência por integrante.
8. `historico_reservas_integrantes`: Histórico das alterações de reserva de cada meta.

## 🧪 Verificação de Código

```bash
npm run typecheck   # Validação de tipos do TypeScript (0 erros)
npm run lint        # Verificação do ESLint (0 erros)
npm run build       # Build de produção do Next.js
```
