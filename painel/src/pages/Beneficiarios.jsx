import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { brl, data } from '../lib/formatar.js';

export default function Beneficiarios() {
  const [busca, setBusca] = useState('');
  const [lista, setLista] = useState([]);
  const [selecionado, setSelecionado] = useState(null);
  const [detalhe, setDetalhe] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    buscar();
  }, []);

  async function buscar(evento) {
    evento?.preventDefault();
    let consulta = supabase
      .from('beneficiarios')
      .select('id, matricula, nome, cidade, situacao, plano:planos(nome, tipo_acomodacao)')
      .order('nome')
      .limit(100);
    if (busca.trim()) {
      const termo = busca.trim();
      consulta = consulta.or(`nome.ilike.%${termo}%,matricula.ilike.%${termo}%`);
    }
    const { data: linhas, error } = await consulta;
    if (error) return setErro(error.message);
    setErro('');
    setLista(linhas ?? []);
  }

  async function abrir(id) {
    setSelecionado(id);
    const { data: ficha, error } = await supabase
      .from('beneficiarios')
      .select('*, plano:planos(*), mensalidades(*), exames(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) return setErro(error.message);
    setDetalhe(ficha);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-azul-900">Beneficiários</h1>
      <form onSubmit={buscar} className="mt-4 flex gap-2">
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome ou matrícula"
          className="w-full max-w-md rounded-lg border border-slate-300 px-3 py-2 focus:border-azul-500 focus:outline-none"
        />
        <button className="rounded-lg bg-azul-600 px-4 py-2 font-semibold text-white hover:bg-azul-700">Buscar</button>
      </form>
      {erro && <p className="mt-3 text-red-600">{erro}</p>}

      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <div className="xl:col-span-2 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-azul-50 text-azul-900">
              <tr>
                <th className="px-3 py-2">Matrícula</th>
                <th className="px-3 py-2">Nome</th>
                <th className="px-3 py-2">Plano</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((b) => (
                <tr
                  key={b.id}
                  onClick={() => abrir(b.id)}
                  className={`cursor-pointer border-t hover:bg-azul-50 ${selecionado === b.id ? 'bg-azul-50' : ''}`}
                >
                  <td className="px-3 py-2">{b.matricula}</td>
                  <td className="px-3 py-2">{b.nome}</td>
                  <td className="px-3 py-2">{b.plano?.nome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-3 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          {!detalhe && <p className="text-slate-500">Selecione um beneficiário para ver o detalhe.</p>}
          {detalhe && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-azul-900">{detalhe.nome}</h2>
                <p className="text-sm text-slate-500">
                  {detalhe.matricula} · {detalhe.cidade} · adesão em {data(detalhe.data_adesao)}
                </p>
                <p className="mt-1 text-sm">
                  Plano: <strong>{detalhe.plano?.nome}</strong> ({detalhe.plano?.tipo_acomodacao}) ·{' '}
                  {brl(detalhe.plano?.valor_mensal)}/mês
                </p>
              </div>

              <div>
                <h3 className="mb-2 font-semibold">Mensalidades</h3>
                <ul className="max-h-48 divide-y overflow-y-auto text-sm">
                  {detalhe.mensalidades
                    .sort((a, b) => b.competencia.localeCompare(a.competencia))
                    .map((m) => (
                      <li key={m.id} className="flex justify-between py-1.5">
                        <span>{data(m.competencia)}</span>
                        <span className={m.pago_em ? 'text-emerald-600' : 'text-red-600'}>
                          {m.pago_em ? `paga em ${data(m.pago_em)}` : 'em aberto'}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>

              <div>
                <h3 className="mb-2 font-semibold">Exames</h3>
                {detalhe.exames.length === 0 && <p className="text-sm text-slate-500">Nenhum exame.</p>}
                <ul className="divide-y text-sm">
                  {detalhe.exames.map((e) => (
                    <li key={e.id} className="flex justify-between py-1.5">
                      <span>{e.tipo}</span>
                      <span className="text-slate-500">{e.status}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
