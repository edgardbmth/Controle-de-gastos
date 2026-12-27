# Controle de Gastos (Entregas) *EM DESEMVOLVIMENTO*

Aplicação web *mobile-first* para registro diário de entregas, quilometragem rodada, ganhos brutos, despesas detalhadas e lucro líquido — com autenticação de usuários e sincronização em nuvem via **Supabase**.

## Acesse o app online

- **Link de acesso:** [https://controle-de-gastos-gaq0.onrender.com](https://controle-de-gastos-gaq0.onrender.com)

## Funcionalidades

- **Autenticação completa (Supabase Auth):** Cadastro/login com e-mail e senha, login social com conta Google (OAuth 2.0) e isolamento de dados por usuário via *Row Level Security* (RLS).
- **Lançamento diário:** Data, KM rodados, quantidade de entregas, ganho bruto, gasolina, comida, pedágio, outros gastos e observações.
- **Resumo financeiro detalhado:** Exibição individual de Gasolina, Comida, Pedágio e Outros antes do Total Gasto.
- **Indicadores automáticos:** Lucro líquido, ganho bruto, total de KM/entregas, média de `R$ / KM` e `R$ / Entrega`.
- **Filtros e comparativo:** Visualização por **Hoje**, **7 dias**, **Mês** e **Tudo**, comparando lucro, KM e entregas com o período anterior.
- **Exportação:** Download do histórico em formato **CSV**.

## Tecnologias utilizadas

- **Front-end:** HTML5, CSS3 e JavaScript puro (Vanilla JS)
- **Back-end / Banco de dados:** Supabase (PostgreSQL, Auth e RLS)
- **Hospedagem:** Render (Static Site)

## Estrutura do projeto

```text
Controle-de-gastos/
├── index.html
├── style.css
├── app.js
└── README.md
```

## Configuração rápida

1. **Banco de dados (Supabase):** Crie a tabela `public.registros_entregas` (com `user_id` referenciando `auth.users(id)`) e ative as políticas de RLS filtrando por `auth.uid() = user_id`.
2. **Credenciais:** Preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY` no arquivo `app.js` (*Project Settings > API*).
3. **Autenticação e URLs:**
   - No Supabase (**Authentication > URL Configuration**), configure `https://controle-de-gastos-gaq0.onrender.com` em **Site URL** e **Redirect URLs**.
   - No Google Cloud Console (**Google Auth Platform > Clientes**), adicione `https://controle-de-gastos-gaq0.onrender.com` em **Origens JavaScript autorizadas** e o callback do Supabase em **URIs de redirecionamento autorizados**.
4. **Deploy (Render):** Crie um **Static Site** conectado ao repositório com **Publish Directory** definido como `.`.

## Próximos passos (Roadmap)

- [ ] Adicionar `manifest.json` e *Service Worker* para suporte a **PWA** (instalação na tela inicial).
- [ ] Empacotar a aplicação em **APK** para Android via PWABuilder.

## Autor

Desenvolvido por **Edgard Aparecido Figueiredo** (`@edgardbmth`).
