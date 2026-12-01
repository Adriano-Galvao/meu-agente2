import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

const BASE_URL = `${import.meta.env.VITE_SUPABASE_URL ?? 'https://SEU-PROJETO.supabase.co'}/functions/v1/api`;

function gerarChave() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `pk_painel_${hex}`;
}

const mascarar = (chave) => (chave ? `${chave.slice(0, 12)}${'•'.repeat(20)}` : '');

const ENDPOINTS = [
  {
    metodo: 'GET',
    caminho: '/beneficiarios',
    descricao: 'Lista beneficiários com busca opcional.',
    parametros: ['busca (texto, opcional): nome ou matrícula', 'limite (número, opcional, máximo 200)'],
    curl: `curl -H "x-api-key: SUA_CHAVE" "${BASE_URL}/beneficiarios?busca=ana&limite=5"`,
    resposta: `[
  {
    "id": "b3f1c2d4-0000-4000-8000-000000000001",
    "matricula": "MAT00001",
    "nome": "Ana Souza",
    "cidade": "Goiânia",
    "situacao": "ativo",
    "plano": { "nome": "Plano Conforto", "tipo_acomodacao": "Apartamento" }
  }
]`,
  },
  {
    metodo: 'GET',
    caminho: '/beneficiarios/{id}',
    descricao: 'Detalhe de um beneficiário, com plano, mensalidades e exames.',
    parametros: ['id (uuid, obrigatório no caminho)'],
    curl: `curl -H "x-api-key: SUA_CHAVE" "${BASE_URL}/beneficiarios/ID_DO_BENEFICIARIO"`,
    resposta: `{
  "id": "ID_DO_BENEFICIARIO",
  "nome": "Ana Souza",
  "plano": { "nome": "Plano Conforto", "valor_mensal": 549.9 },
  "mensalidades": [ { "competencia": "2026-10-01", "pago_em": null } ],
  "exames": [ { "tipo": "Glicemia de jejum", "status": "agendado" } ]
}`,
  },
  {
    metodo: 'GET',
    caminho: '/inadimplentes',
    descricao: 'Mensalidades vencidas e não pagas, com dias de atraso e valor devido.',
    parametros: [],
    curl: `curl -H "x-api-key: SUA_CHAVE" "${BASE_URL}/inadimplentes"`,
    resposta: `[
  {
    "mensalidade_id": "c7a0e9f2-0000-4000-8000-000000000009",
    "beneficiario_id": "b3f1c2d4-0000-4000-8000-000000000001",
    "beneficiario": "Ana Souza",
    "plano": "Plano Conforto",
    "competencia": "2026-10-01",
    "vencimento": "2026-10-10",
    "dias_atraso": 52,
    "valor_devido": 549.9
  }
]`,
  },
  {
    metodo: 'GET',
    caminho: '/exames',
    descricao: 'Lista exames, com filtro opcional por status.',
    parametros: ['status (opcional): solicitado, agendado, realizado ou cancelado'],
    curl: `curl -H "x-api-key: SUA_CHAVE" "${BASE_URL}/exames?status=agendado"`,
    resposta: `[
  {
    "id": "e1d2c3b4-0000-4000-8000-000000000015",
    "tipo": "Hemograma completo",
    "status": "agendado",
    "data_solicitacao": "2026-03-01",
    "data_realizacao": null,
    "beneficiario": { "nome": "Bruno Lima", "matricula": "MAT00002" }
  }
]`,
  },
  {
    metodo: 'POST',
    caminho: '/contatos-cobranca',
    descricao: 'Registra um contato de cobrança com o beneficiário.',
    parametros: [
      'beneficiario_id (uuid, obrigatório)',
      'canal (obrigatório): telefone, email, whatsapp ou sms',
      'mensalidade_id (uuid, opcional)',
      'observacao (texto, opcional)',
    ],
    curl: `curl -X POST -H "x-api-key: SUA_CHAVE" -H "Content-Type: application/json" \\
  -d '{"beneficiario_id":"ID_DO_BENEFICIARIO","canal":"whatsapp","observacao":"Lembrete de pagamento"}' \\
  "${BASE_URL}/contatos-cobranca"`,
    resposta: `{
  "id": "f0e1d2c3-0000-4000-8000-000000000020",
  "beneficiario_id": "b3f1c2d4-0000-4000-8000-000000000001",
  "canal": "whatsapp",
  "observacao": "Lembrete de pagamento",
  "criado_em": "2026-12-01T15:30:00Z"
}`,
  },
  {
    metodo: 'POST',
    caminho: '/acoes-agente',
    descricao: 'Registra no painel uma ação executada pelo agente.',
    parametros: ['acao (texto, obrigatório)', 'payload (objeto JSON, opcional)'],
    curl: `curl -X POST -H "x-api-key: SUA_CHAVE" -H "Content-Type: application/json" \\
  -d '{"acao":"consultar_inadimplentes","payload":{"origem":"teste"}}' \\
  "${BASE_URL}/acoes-agente"`,
    resposta: `{
  "id": "a9b8c7d6-0000-4000-8000-000000000030",
  "acao": "consultar_inadimplentes",
  "payload": { "origem": "teste" },
  "origem": "agente",
  "criado_em": "2026-12-01T15:31:00Z"
}`,
  },
];

function Endpoint({ e }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center gap-3">
        <span
          className={`rounded px-2 py-0.5 text-xs font-bold text-white ${e.metodo === 'GET' ? 'bg-emerald-600' : 'bg-azul-600'}`}
        >
          {e.metodo}
        </span>
        <code className="font-semibold text-azul-900">{e.caminho}</code>
      </div>
      <p className="mt-2 text-sm text-slate-600">{e.descricao}</p>
      {e.parametros.length > 0 && (
        <ul className="mt-2 list-inside list-disc text-sm text-slate-600">
          {e.parametros.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs font-semibold uppercase text-slate-400">Exemplo de requisição</p>
      <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">{e.curl}</pre>
      <p className="mt-3 text-xs font-semibold uppercase text-slate-400">Exemplo de resposta</p>
      <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs text-slate-800">{e.resposta}</pre>
    </div>
  );
}

export default function Documentacao() {
  const [chaveAtiva, setChaveAtiva] = useState(null);
  const [revelada, setRevelada] = useState(false);
  const [copiada, setCopiada] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    garantirChave();
  }, []);

  // Primeiro acesso: gera a chave da conta logada, se ainda não houver uma ativa.
  async function garantirChave() {
    const { data: ativa, error } = await supabase
      .from('api_keys')
      .select('id, chave')
      .eq('revogada', false)
      .order('criada_em', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return setErro(error.message);
    if (ativa) return setChaveAtiva(ativa.chave);
    await novaChave();
  }

  async function novaChave() {
    const anterior = chaveAtiva ? await supabase.from('api_keys').update({ revogada: true }).eq('revogada', false) : null;
    if (anterior?.error) return setErro(anterior.error.message);
    const chave = gerarChave();
    const { error } = await supabase.from('api_keys').insert({ nome: 'api_painel', chave });
    if (error) return setErro(error.message);
    setErro('');
    setChaveAtiva(chave);
    setRevelada(false);
  }

  async function copiar() {
    await navigator.clipboard.writeText(chaveAtiva);
    setCopiada(true);
    setTimeout(() => setCopiada(false), 2000);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-azul-900">Documentação da API</h1>
        <p className="text-sm text-slate-500">Use esta API para consultar e registrar dados do painel. Dados fictícios.</p>
      </div>

      <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="font-semibold text-azul-900">Chave de API da conta</h2>
        <p className="mt-1 text-sm text-slate-500">
          Salve no Vault do Supabase como <code>api_painel</code>. O agente lê de lá.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <code className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm">
            {chaveAtiva ? (revelada ? chaveAtiva : mascarar(chaveAtiva)) : 'Gerando chave...'}
          </code>
          <button
            onClick={() => setRevelada(!revelada)}
            disabled={!chaveAtiva}
            className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            {revelada ? 'Ocultar' : 'Revelar'}
          </button>
          <button
            onClick={copiar}
            disabled={!chaveAtiva}
            className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            {copiada ? 'Copiada' : 'Copiar'}
          </button>
          <button
            onClick={novaChave}
            className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white hover:bg-red-700"
            title="Gera uma nova chave e revoga a anterior"
          >
            Gerar nova
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-400">Gerar nova revoga a chave anterior, que deixa de funcionar na API.</p>
        {erro && <p className="mt-3 text-sm text-red-600">{erro}</p>}
      </section>

      <section>
        <h2 className="mb-1 font-semibold text-azul-900">URL base</h2>
        <code className="block rounded-lg bg-slate-100 px-3 py-2 text-sm">{BASE_URL}</code>
        <p className="mt-2 text-sm text-slate-500">
          Toda chamada exige o header <code>x-api-key</code>. Chave inválida ou revogada retorna 401.
        </p>
      </section>

      <section className="space-y-4">
        {ENDPOINTS.map((e) => (
          <Endpoint key={`${e.metodo}${e.caminho}`} e={e} />
        ))}
      </section>
    </div>
  );
}
