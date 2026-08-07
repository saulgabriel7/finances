# Fechou! — Sistema de Gestão Financeira e Relatórios para Equipes de Missão e Testemunho

Documentação completa do projeto **Fechou!**, estruturada para contextualizar assistentes de IA e desenvolvedores em novas conversas.

---

## 📌 1. Visão Geral do Projeto

O **Fechou!** é uma aplicação web feita para **equipes de missão e testemunho da igreja** que viajam para diversos países (com foco em países do Caribe, América Latina, Europa, África e Ásia). 

Como as equipes partem em missão para realizar captação de recursos (*"restauração material"*), o sistema permite:
- Cadastrar a equipe, área de atuação (país com bandeira) e lista de integrantes.
- Calcular a **Meta de Arrecadação por Integrante** (custo de estadia por pessoa/dia + passagem de volta para o Brasil).
- Controlar o **aviso e a data limite de compra da passagem de retorno ao Brasil**.
- Exibir valores tanto na **moeda local do país de destino** (ex: `XCD`, `DOP`, `EUR`, `USD`) quanto convertidos para **Reais (R$)** em tempo real.
- Registrar o **Relatório Diário de Atividade Voluntária e Testemunho** por integrante.
- Gerar **relatórios e PDFs** com filtros por período e integrante.
- Utilizar um **Assistente de IA Inteligente** (Groq / Llama 3.3) capaz de executar tarefas (Function Calling) como registrar gastos, salvar relatórios e consultar metas.

---

## 🗺️ 2. Estrutura de Navegação (4 Abas Principais)

O projeto possui uma navegação simplificada e focada exclusivamente nas necessidades das equipes de missão:

1. **`/dashboard` — Visão Geral**:
   - **Alerta da Passagem de Volta ao Brasil**: Banner proeminente com aviso e contagem regressiva para a data limite de retorno.
   - **Saldos & Metas**: Saldo disponível da equipe, Meta por Integrante (na moeda do país e em R$) e Status da Passagem.
   - **Progresso do Orçamento da Missão**: Barra de progresso visual (`% Arrecadado`) e resumo de Doações/Entradas x Gastos Previstos no mês.
   - **Integrantes da Equipe**: Lista de integrantes cadastrados, metas individuais e atalho para o Diário.
   - **Modal de Edição de Dados (`EditMissionDialog`)**: Botão para alterar diárias, duração da missão, moeda, voos e integrantes a qualquer momento com recálculo instantâneo.
2. **`/relatorios` — Relatórios Financeiros**:
   - Filtros por período (diário, semanal, mensal, personalizado) e tipo (entradas/saídas/categoria/integrante) com totais e exportação em PDF.
3. **`/relatorio-diario` — Relatório Diário de Testemunho**:
   - Formulário dinâmico para registrar o diário de atividades voluntárias por integrante da missão ou pela equipe geral.
4. **`/assistente` — Assistente Virtual de IA**:
   - Chatbot inteligente capaz de receber comandos em linguagem natural, acionar ferramentas (*Function Calling*) para lançar despesas, consultar metas e preencher o relatório diário de testemunho.

---

## 🎯 3. Fluxo de Onboarding (3 Seções)

Quando a equipe cria a conta, passa por uma configuração em 3 passos simples:

- **Seção 1 — Nome da Equipe e Área de Missão**:
  - Nome da equipe (ex: `Equipe Granada`).
  - País de destino com seletor de bandeiras e busca (`CountrySelectPicker`).
  - Lista com os nomes dos integrantes da equipe.
- **Seção 2 — Orçamento da Estadia, Dias e Passagem de Volta**:
  - **Diária por Pessoa**: Valor gasto por dia para 1 integrante na moeda da missão.
  - **Quantidade de Dias da Missão**: Tempo de permanência no país (ex: 120 dias).
  - **Moeda da Missão**: Seletor customizado (`CurrencySelectPicker`) com moedas do Caribe (XCD, DOP, HTG, CUP, JMD, etc.) e globais.
  - **Data de Chegada no País**: ex: `11/08/2026`.
  - **Data Limite de Retorno**: Calculada automaticamente (`Data de Chegada + Dias da Missão`).
  - **Passagem de Volta por Pessoa**: Valor na moeda local (`≈ R$ em Reais`).
- **Seção 3 — Gastos da Missão**:
  - Despesas iniciais de viagem (Alimentação, Transporte, Moradia, Compras, etc.).

---

## 🧮 4. Lógica de Cálculos e Regras de Negócio

- **Estadia por Integrante (Moeda Local)** = `Diária por Pessoa × Quantidade de Dias`
- **Estadia por Integrante em Reais (R$)** = `Conversão via API de Câmbio / Fallback`
- **Passagem por Integrante (Moeda Local)** = `Informada na Moeda Local (≈ R$ em Reais)`
- **Meta por Integrante (Moeda Local)** = `Estadia por Integrante (Moeda Local) + Passagem por Integrante (Moeda Local)`
- **Meta por Integrante em Reais (R$)** = `(Estadia em R$) + (Passagem em R$)`
- **Orçamento Total da Equipe** = `Meta por Integrante × Número de Integrantes`
- **Data limite do Alerta de Passagem** = `Data de Chegada + Quantidade de Dias da Missão`

---

## 🎨 5. Componentes de UI/UX Especiais

- **`CountrySelectPicker`**: Componente customizado com gatilho contendo a bandeira grande, nome do país e badge da moeda. Possui campo de busca sem diferenciação de acentos e abas por região (`Caribe 🏝️`, `América Latina 🌎`, `Europa 🇪🇺`, `África 🌍`).
- **`CurrencySelectPicker`**: Seletor fluido de moedas com busca instantânea e suporte a 14+ moedas do Caribe (XCD, DOP, HTG, CUP, JMD, BSD, BBD, TTD, ANG, AWG, BZD, GYD, SRD, KYD) e moedas globais.
- **`EditMissionDialog`**: Modal de edição no Dashboard para alterar qualquer dado da missão em tempo real.
- **Interatividade & Usabilidade**: Todos os elementos interativos (botões, seletores, abas, links e checkboxes) possuem `cursor-pointer` habilitado por padrão.

---

## 💻 6. Stack Tecnológica

- **Framework**: Next.js 16 (App Router + Turbopack) + React 19 + TypeScript.
- **Estilização**: Tailwind CSS (Tema Escuro / Dark Mode Glassmorphism com Shadcn/UI).
- **Banco de Dados & Autenticação**: Supabase (PostgreSQL com RLS + Client/Server Auth).
- **Inteligência Artificial**: Groq API (`llama-3.3-70b-versatile`) com suporte a Function Calling.
- **Conversão Financeira**: Frankfurter API (dados do Banco Central Europeu) com fallback para CDN estático e câmbio em tempo real.
- **PDF Export**: Rota de API dinâmica (`/api/export-pdf`) formatando relatórios para impressão da equipe.

---

## 📋 7. Resumo das Tabelas do Banco de Dados (Supabase SQL)

1. `public.equipe_missao`: Guarda dados da equipe (`nome_equipe`, `pais_destino`, `diaria_por_pessoa`, `dias_estadia`, `data_chegada`, `moeda_estadia`, `passagem_volta_por_pessoa`, `data_limite_passagem_volta`, `passagem_volta_paga`).
2. `public.integrantes_equipe`: Guarda a lista dos integrantes da equipe (`user_id`, `nome`).
3. `public.relatorios_testemunho`: Registros dos relatórios diários de testemunho (`user_id`, `data`, `nome_integrante`, `respostas`).
4. `public.receitas` / `public.gastos_avulsos`: Entradas e despesas registradas com campo opcional `nome_integrante`.
5. `public.reservas`: Saldos de fundos da equipe por país/projeto.
