# Produtividade WMS

Aplicação web responsiva para acompanhamento de produtividade operacional, com autenticação Supabase, perfis e painel de atividades.

## Tecnologias
- React + Vite
- Supabase Auth
- Supabase Database com Row Level Security (RLS)
- Lucide React

## Configuração do Supabase
1. Abra o projeto Supabase que será utilizado.
2. No SQL Editor, execute todo o arquivo `supabase/schema.sql`.
3. Em Project Settings → API, copie a Project URL e a chave publishable (ou anon legado).
4. Configure as variáveis de ambiente no ambiente de hospedagem: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
5. Cadastre o primeiro usuário pela tela de acesso.
6. Para torná-lo administrador, execute no SQL Editor, substituindo o e-mail:

```sql
update public.profiles set role='admin'
where id=(select id from auth.users where email='SEU_EMAIL@EMPRESA.COM');
```

A chave publishable/anon pode ser usada no frontend porque o acesso aos dados é limitado pelas políticas RLS. Nunca coloque a chave service_role ou qualquer segredo privado no frontend ou no GitHub.

## Rodar localmente
```bash
npm install
cp .env.example .env.local
# preencha as duas variáveis do Supabase
npm run dev
```

## Publicação
```bash
npm run build
```
Publique a pasta dist em Vercel, Netlify ou outro serviço compatível com Vite. Configure as mesmas variáveis de ambiente na hospedagem e inclua o domínio publicado nas URLs de redirecionamento do Supabase Auth.

## Incluído nesta primeira versão
- Login, cadastro e recuperação de senha.
- Sessão persistente e renovação automática de token.
- Perfis administrador e operador.
- Painel com total de atividades, concluídas, unidades e tempo médio.
- Histórico de atividades recentes.
- Layout adaptável para desktop e celular.
- RLS para restringir perfis e atividades por usuário/perfil.

## Operação e relatórios
- Iniciar uma atividade com registro automático de data/hora.
- Finalizar uma atividade informando a quantidade movimentada.
- Cancelar atividades em andamento.
- Medir duração por atividade.
- Relatório por operador (visão de equipe para administradores).
- Filtro de período e exportação CSV.
- Administração de perfis de operador e administrador.

As atividades iniciadas ficam associadas ao usuário autenticado. Operadores consultam apenas seus próprios registros; administradores podem consultar toda a operação conforme as políticas RLS.
