import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { data } from '../lib/formatar.js';

const STATUS = ['todos', 'solicitado', 'agendado', 'realizado', 'cancelado'];

export default function Exames() {
  const [filtro, setFiltro] = useState('todos');
  const [lista, setLista] = useState([]);
  const [erro, setErro] = useState('');

  useEffect(() => {
    carregar();
  }, [filtro]);

  async function carregar() {
    let consulta = supabase
      .from('exames')
      .select('id, tipo, status, data_solicitacao, data_realizacao, beneficiario:beneficiarios(nome, matricula)')
      .order('data_solicitacao', { ascending: false })
      .limit(200);
    if (filtro !== 'todos') consulta = consulta.eq('status', filtro);
    const { data: linhas, error } = await consulta;
    if (error) return setErro(error.message);
    setErro('');
    setLista(linhas ?? []);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-azul-900">Exames</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        {STATUS.map((s) => (
          <button
            key={s}
            onClick={() => setFiltro(s)}
            className={`rounded-full px-4 py-1.5 text-sm ${
              filtro === s ? 'bg-azul-600 text-white' : 'bg-white ring-1 ring-slate-300 hover:bg-azul-50'
            }`}
          >
            {s}
          </button>
        ))}
      </div>
      {erro && <p className="mt-3 text-red-600">{erro}</p>}

      <div className="mt-6 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-azul-50 text-azul-900">
            <tr>
              <th className="px-3 py-2">Beneficiário</th>
              <th className="px-3 py-2">Exame</th>
              <th className="px-3 py-2">Solicitado em</th>
              <th className="px-3 py-2">Realizado em</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="px-3 py-2">{e.beneficiario?.nome}</td>
                <td className="px-3 py-2">{e.tipo}</td>
                <td className="px-3 py-2">{data(e.data_solicitacao)}</td>
                <td className="px-3 py-2">{data(e.data_realizacao)}</td>
                <td className="px-3 py-2">{e.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {lista.length === 0 && <p className="p-6 text-slate-500">Nenhum exame neste filtro.</p>}
      </div>
    </div>
  );
}
