import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { brl, hojeIso, inicioMesIso, inicioProxMesIso } from '../lib/formatar.js';

function Cartao({ titulo, valor, detalhe }) {
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-sm text-slate-500">{titulo}</p>
      <p className="mt-2 text-3xl font-bold text-azul-900">{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-slate-400">{detalhe}</p>}
    </div>
  );
}

export default function Dashboard() {
  const [numeros, setNumeros] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    const hoje = hojeIso();
    const inicio = inicioMesIso();
    const fim = inicioProxMesIso();

    const [ativos, vencidas, inadimplentes, receita, exames] = await Promise.all([
      supabase.from('beneficiarios').select('id', { count: 'exact', head: true }).eq('situacao', 'ativo'),
      supabase.from('mensalidades').select('id', { count: 'exact', head: true }).lt('vencimento', hoje),
      supabase.from('v_inadimplentes').select('mensalidade_id', { count: 'exact', head: true }),
      supabase.from('mensalidades').select('valor').gte('pago_em', inicio).lt('pago_em', fim),
      supabase.from('exames').select('id', { count: 'exact', head: true }).gte('data_solicitacao', inicio).lt('data_solicitacao', fim),
    ]);

    const falha = [ativos, vencidas, inadimplentes, receita, exames].find((r) => r.error);
    if (falha) {
      setErro(falha.error.message);
      return;
    }

    const totalReceita = (receita.data ?? []).reduce((soma, m) => soma + Number(m.valor), 0);
    const percentual = vencidas.count ? (inadimplentes.count / vencidas.count) * 100 : 0;

    setNumeros({
      ativos: ativos.count ?? 0,
      receita: totalReceita,
      percentual,
      exames: exames.count ?? 0,
      inadimplentes: inadimplentes.count ?? 0,
    });
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-azul-900">Dashboard</h1>
      <p className="mb-6 text-sm text-slate-500">Números do mês corrente. Dados fictícios.</p>
      {erro && <p className="text-red-600">Erro ao carregar: {erro}</p>}
      {numeros && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Cartao titulo="Beneficiários ativos" valor={numeros.ativos} />
          <Cartao titulo="Receita do mês" valor={brl(numeros.receita)} detalhe="Mensalidades pagas no mês" />
          <Cartao
            titulo="% de inadimplência"
            valor={`${numeros.percentual.toFixed(1)}%`}
            detalhe={`${numeros.inadimplentes} mensalidades vencidas em aberto`}
          />
          <Cartao titulo="Exames no mês" valor={numeros.exames} detalhe="Solicitados no mês" />
        </div>
      )}
    </div>
  );
}
