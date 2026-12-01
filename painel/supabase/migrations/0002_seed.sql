-- Seed fictício: 3 planos, 40 beneficiários, 12 meses de mensalidades (cerca de 20% inadimplentes) e 60 exames.
select setseed(0.42);

insert into planos (nome, tipo_acomodacao, valor_mensal) values
  ('Plano Essencial', 'Enfermaria', 289.90),
  ('Plano Conforto', 'Apartamento', 549.90),
  ('Plano Premium', 'Executivo', 899.90);

insert into beneficiarios (matricula, nome, data_nascimento, sexo, cidade, email, telefone, plano_id, data_adesao, situacao)
select
  'MAT' || lpad(i::text, 5, '0'),
  (array['Ana','Bruno','Carla','Diego','Elisa','Fábio','Gabriela','Henrique','Isabela','João'])[(i % 10) + 1]
    || ' ' ||
  (array['Souza','Lima','Pereira','Rocha','Ferreira','Alves','Costa','Mendes','Ribeiro','Nunes'])[((i * 7) % 10) + 1],
  date '1960-01-01' + (i * 311 % 15000),
  case when i % 2 = 0 then 'F' else 'M' end,
  'Goiânia',
  'beneficiario' || i || '@exemplo.com',
  '(62) 9' || lpad((10000000 + i * 1234)::text, 8, '0'),
  (select id from planos order by nome offset (i % 3) limit 1),
  date '2022-01-01' + (i * 17 % 1200),
  'ativo'
from generate_series(1, 40) as i;

insert into mensalidades (beneficiario_id, competencia, vencimento, valor, pago_em)
select
  b.id,
  g.comp::date,
  g.comp::date + 9,
  p.valor_mensal,
  case
    when g.comp::date + 9 < current_date and random() >= 0.20
      then g.comp::date + 9 - (floor(random() * 8))::int
    else null
  end
from beneficiarios b
join planos p on p.id = b.plano_id
cross join generate_series(timestamp '2026-01-01', timestamp '2026-12-01', interval '1 month') as g(comp);

insert into exames (beneficiario_id, tipo, data_solicitacao, data_realizacao, status)
select
  s.bid,
  s.tipo,
  s.dsol,
  case when s.st = 'realizado' then s.dsol + 7 end,
  s.st
from (
  select
    (select id from beneficiarios order by matricula offset (i % 40) limit 1) as bid,
    (array['Hemograma completo','Glicemia de jejum','Colesterol total','TSH','Ultrassonografia abdominal','Raio-X de tórax','Eletrocardiograma','Mamografia','Ressonância magnética','Urina tipo I'])[(i % 10) + 1] as tipo,
    date '2026-01-05' + (i * 4) as dsol,
    (array['solicitado','agendado','realizado','realizado','cancelado'])[(i % 5) + 1] as st
  from generate_series(1, 60) as i
) s;
