// Edge Function "api": API do painel para o agente.
// Toda chamada exige o header x-api-key. Chave inexistente ou revogada retorna 401.
// O agente não faz login como pessoa: usa uma chave própria e revogável.
// A service role fica somente dentro do Supabase, nunca sai daqui.
import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } },
);

const CANAIS = ['telefone', 'email', 'whatsapp', 'sms'];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function lerJson(req: Request) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const partes = url.pathname.split('/').filter(Boolean);
  const idx = partes.indexOf('api');
  const rota = idx >= 0 ? partes.slice(idx + 1) : partes;

  // Toda chamada exige x-api-key válida (não revogada).
  const chave = req.headers.get('x-api-key');
  if (!chave) return json({ erro: 'Header x-api-key ausente' }, 401);

  const { data: chaveValida, error: erroChave } = await supabase
    .from('api_keys')
    .select('id')
    .eq('chave', chave)
    .eq('revogada', false)
    .maybeSingle();

  if (erroChave) return json({ erro: 'Falha ao validar a chave' }, 500);
  if (!chaveValida) return json({ erro: 'Chave inválida ou revogada' }, 401);

  const metodo = req.method;

  try {
    // GET /beneficiarios?busca=&limite=
    if (metodo === 'GET' && rota[0] === 'beneficiarios' && rota.length === 1) {
      const busca = url.searchParams.get('busca');
      const limite = Math.min(Number(url.searchParams.get('limite') ?? 50), 200);
      let consulta = supabase
        .from('beneficiarios')
        .select('id, matricula, nome, cidade, situacao, plano:planos(nome, tipo_acomodacao)')
        .order('nome')
        .limit(limite);
      if (busca) consulta = consulta.or(`nome.ilike.%${busca}%,matricula.ilike.%${busca}%`);
      const { data, error } = await consulta;
      if (error) throw error;
      return json(data);
    }

    // GET /beneficiarios/{id}
    if (metodo === 'GET' && rota[0] === 'beneficiarios' && rota.length === 2) {
      const { data, error } = await supabase
        .from('beneficiarios')
        .select('*, plano:planos(*), mensalidades(*), exames(*)')
        .eq('id', rota[1])
        .maybeSingle();
      if (error) throw error;
      if (!data) return json({ erro: 'Beneficiário não encontrado' }, 404);
      return json(data);
    }

    // GET /inadimplentes
    if (metodo === 'GET' && rota[0] === 'inadimplentes' && rota.length === 1) {
      const { data, error } = await supabase
        .from('v_inadimplentes')
        .select('*')
        .order('dias_atraso', { ascending: false });
      if (error) throw error;
      return json(data);
    }

    // GET /exames?status=
    if (metodo === 'GET' && rota[0] === 'exames' && rota.length === 1) {
      const status = url.searchParams.get('status');
      let consulta = supabase
        .from('exames')
        .select('id, tipo, status, data_solicitacao, data_realizacao, beneficiario:beneficiarios(nome, matricula)')
        .order('data_solicitacao', { ascending: false });
      if (status) consulta = consulta.eq('status', status);
      const { data, error } = await consulta;
      if (error) throw error;
      return json(data);
    }

    // POST /contatos-cobranca
    if (metodo === 'POST' && rota[0] === 'contatos-cobranca' && rota.length === 1) {
      const corpo = await lerJson(req);
      if (!corpo?.beneficiario_id || !CANAIS.includes(corpo?.canal)) {
        return json({ erro: 'Informe beneficiario_id e canal (telefone, email, whatsapp ou sms)' }, 400);
      }
      const { data, error } = await supabase
        .from('contatos_cobranca')
        .insert({
          beneficiario_id: corpo.beneficiario_id,
          mensalidade_id: corpo.mensalidade_id ?? null,
          canal: corpo.canal,
          observacao: corpo.observacao ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return json(data, 201);
    }

    // POST /acoes-agente
    if (metodo === 'POST' && rota[0] === 'acoes-agente' && rota.length === 1) {
      const corpo = await lerJson(req);
      if (!corpo?.acao) return json({ erro: 'Informe o campo acao' }, 400);
      const { data, error } = await supabase
        .from('acoes_agente')
        .insert({ acao: corpo.acao, payload: corpo.payload ?? null, origem: 'agente' })
        .select()
        .single();
      if (error) throw error;
      return json(data, 201);
    }

    return json({ erro: 'Rota não encontrada' }, 404);
  } catch (e) {
    return json({ erro: String((e as Error).message ?? e) }, 500);
  }
});
