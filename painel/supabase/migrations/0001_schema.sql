-- Esquema do painel (dados fictícios). Todas as tabelas com RLS ligado.
create extension if not exists pgcrypto;

create table planos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo_acomodacao text not null check (tipo_acomodacao in ('Enfermaria','Apartamento','Executivo')),
  valor_mensal numeric(10,2) not null,
  ativo boolean not null default true
);

create table beneficiarios (
  id uuid primary key default gen_random_uuid(),
  matricula text not null unique,
  nome text not null,
  data_nascimento date not null,
  sexo text check (sexo in ('F','M')),
  cidade text not null default 'Goiânia',
  email text,
  telefone text,
  plano_id uuid references planos(id),
  data_adesao date not null,
  situacao text not null default 'ativo' check (situacao in ('ativo','inativo'))
);

create table mensalidades (
  id uuid primary key default gen_random_uuid(),
  beneficiario_id uuid not null references beneficiarios(id) on delete cascade,
  competencia date not null,
  vencimento date not null,
  valor numeric(10,2) not null,
  pago_em date,
  unique (beneficiario_id, competencia)
);

create table exames (
  id uuid primary key default gen_random_uuid(),
  beneficiario_id uuid not null references beneficiarios(id) on delete cascade,
  tipo text not null,
  data_solicitacao date not null,
  data_realizacao date,
  status text not null check (status in ('solicitado','agendado','realizado','cancelado'))
);

create table contatos_cobranca (
  id uuid primary key default gen_random_uuid(),
  beneficiario_id uuid not null references beneficiarios(id) on delete cascade,
  mensalidade_id uuid references mensalidades(id) on delete set null,
  canal text not null check (canal in ('telefone','email','whatsapp','sms')),
  observacao text,
  criado_em timestamptz not null default now(),
  criado_por uuid default auth.uid()
);

create table acoes_agente (
  id uuid primary key default gen_random_uuid(),
  acao text not null,
  payload jsonb,
  origem text not null default 'api',
  criado_em timestamptz not null default now()
);

create table api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null,
  chave text not null unique,
  criada_em timestamptz not null default now(),
  revogada boolean not null default false
);

create table conversas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null default 'Nova conversa',
  criada_em timestamptz not null default now()
);

create table mensagens (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references conversas(id) on delete cascade,
  papel text not null check (papel in ('usuario','agente','erro')),
  conteudo text not null,
  criada_em timestamptz not null default now()
);

-- RLS em todas as tabelas
alter table planos enable row level security;
alter table beneficiarios enable row level security;
alter table mensalidades enable row level security;
alter table exames enable row level security;
alter table contatos_cobranca enable row level security;
alter table acoes_agente enable row level security;
alter table api_keys enable row level security;
alter table conversas enable row level security;
alter table mensagens enable row level security;

-- Usuário autenticado acessa os dados do painel
create policy "autenticado_planos" on planos for all to authenticated using (true) with check (true);
create policy "autenticado_beneficiarios" on beneficiarios for all to authenticated using (true) with check (true);
create policy "autenticado_mensalidades" on mensalidades for all to authenticated using (true) with check (true);
create policy "autenticado_exames" on exames for all to authenticated using (true) with check (true);
create policy "autenticado_contatos" on contatos_cobranca for all to authenticated using (true) with check (true);
create policy "autenticado_acoes" on acoes_agente for all to authenticated using (true) with check (true);

-- Cada usuário só enxerga a própria chave de API
create policy "dono_api_keys_select" on api_keys for select to authenticated using (user_id = auth.uid());
create policy "dono_api_keys_insert" on api_keys for insert to authenticated with check (user_id = auth.uid());
create policy "dono_api_keys_update" on api_keys for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Conversas e mensagens: cada usuário só vê as próprias
create policy "dono_conversas" on conversas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "dono_mensagens" on mensagens for all to authenticated
  using (exists (select 1 from conversas c where c.id = conversa_id and c.user_id = auth.uid()))
  with check (exists (select 1 from conversas c where c.id = conversa_id and c.user_id = auth.uid()));

-- Inadimplentes: mensalidade vencida e não paga, com dias de atraso e valor devido
create view v_inadimplentes with (security_invoker = true) as
select
  m.id as mensalidade_id,
  m.beneficiario_id,
  b.nome as beneficiario,
  p.nome as plano,
  m.competencia,
  m.vencimento,
  (current_date - m.vencimento) as dias_atraso,
  m.valor as valor_devido
from mensalidades m
join beneficiarios b on b.id = m.beneficiario_id
left join planos p on p.id = b.plano_id
where m.pago_em is null and m.vencimento < current_date;

grant select on v_inadimplentes to authenticated;
