# Controle de Entregas

Web app *mobile-first* para registro diário de entregas, quilometragem, ganhos brutos, despesas detalhadas e lucro líquido, com autenticação e sincronização em nuvem via **Supabase**.

## Funcionalidades

- **Autenticação (Supabase Auth):** Cadastro/login com e-mail e senha, acesso via Google (OAuth) e isolamento de dados por usuário com RLS.
- **Lançamentos diários:** Data, KM rodados, entregas, ganho bruto, gasolina, comida, pedágio, outros gastos e observações.
- **Resumo financeiro:** Detalhamento de gastos antes do total, lucro líquido, `R$ / KM` e `R$ / Entrega`.
- **Filtros e comparativo:** Visão por **Hoje**, **7 dias**, **Mês** e **Tudo**, comparando com o período anterior.
- **Exportação:** Download do histórico em **CSV**.

## Tecnologias

- HTML5, CSS3 e JavaScript puro
- Supabase (PostgreSQL, Auth e RLS)
- Render (Static Site)

## Como configurar

1. **Banco de dados:** No SQL Editor do Supabase, crie a tabela `public.registros_entregas` (com `user_id` referenciando `auth.users`) e ative as políticas de RLS filtrando por `auth.uid() = user_id`.
2. **Credenciais:** Preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY` no arquivo `app.js` (*Project Settings > API*).
3. **Auth e OAuth:** No Supabase (**Authentication > URL Configuration**), adicione a URL do site em **Site URL** e **Redirect URLs**. Para o login com Google, ative o provider no Supabase e cadastre a origem do site no Google Cloud Console.
4. **Deploy (Render):** Crie um **Static Site** conectado ao repositório com **Publish Directory** definido como `.`.

## Estrutura

```text
controle-entregas/
├── index.html
├── style.css
├── app.js
└── README.md

Autor
Edgard Aparecido Figueiredo (@edgardbmth)
