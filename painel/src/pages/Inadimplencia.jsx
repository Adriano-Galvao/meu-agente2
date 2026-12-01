import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { brl, data } from '../lib/formatar.js';

const CANAIS = ['telefone', 'email', 'whatsapp', 'sms'];

export default function Inadimplencia() {
  const [lista, setLista] = useState([]);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(null);
  const [canal, setCanal] = useState('whatsapp');
  const [observacao, setObservacao] = useState('');
  const [mensagem, setMensagem] = useState('');

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    const { data: linhas, error } = await supabase
      .from('v_inadimplentes')
      .select('*')
      .order('dias_atraso', { ascending: false })
      .limit(200);
    if (error) return setErro(error.message);
    setErro('');
    setLista(linhas ?? []);
  }

  async function registrarContato(evento) {
    evento.preventDefault();
    const { error } = await supabase.from('contatos_cobranca').insert({
      beneficiario_id: aberto.beneficiario_id,
      mensalidade_id: aberto.mensalidade_id,
      canal,
      observacao: observacao || null,
    });
    if (error) return setErro(error.message);
    setMensagem(`Contato registrado com ${aberto.beneficiario}.`);
    setAberto(null);
    setObservacao('');
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-azul-900">Inadimplência</h1>
      <p className="mb-4 text-sm text-slate-500">Mensalidades vencidas e não pagas. Ordem: maior atraso primeiro.</p>
      {erro && <p className="mb-3 text-red-600">{erro}</p>}
      {mensagem && <p className="mb-3 text-emerald-600">{mensagem}</p>}

      <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-azul-50 text-azul-900">
            <tr>
              <th className="px-3 py-2">Beneficiário</th>
              <th className="px-3 py-2">Plano</th>
              <th className="px-3 py-2">Competência</th>
              <th className="px-3 py-2">Vencimento</th>
              <th className="px-3 py-2">Dias de atraso</th>
              <th className="px-3 py-2">Valor devido</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {lista.map((i) => (
              <tr key={i.mensalidade_id} className="border-t">
                <td className="px-3 py-2">{i.beneficiario}</td>
                <td className="px-3 py-2">{i.plano}</td>
                <td className="px-3 py-2">{data(i.competencia)}</td>
                <td className="px-3 py-2">{data(i.vencimento)}</td>
                <td className="px-3 py-2 font-semibold text-red-600">{i.dias_atraso}</td>
                <td className="px-3 py-2">{brl(i.valor_devido)}</td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => {
                      setAberto(i);
                      setMensagem('');
                    }}
                    className="rounded-lg border border-azul-600 px-3 py-1 text-azul-700 hover:bg-azul-50"
                  >
                    Registrar contato de cobrança
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {lista.length === 0 && <p className="p-6 text-slate-500">Nenhuma inadimplência encontrada.</p>}
      </div>

      {aberto && (
        <form
          onSubmit={registrarContato}
          className="mt-6 max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
        >
          <h2 className="font-semibold text-azul-900">Contato com {aberto.beneficiario}</h2>
          <label className="block text-sm font-medium">
            Canal
            <select
              value={canal}
              onChange={(e) => setCanal(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              {CANAIS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Observação
            <textarea
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <div className="flex gap-2">
            <button className="rounded-lg bg-azul-600 px-4 py-2 font-semibold text-white hover:bg-azul-700">Salvar contato</button>
            <button type="button" onClick={() => setAberto(null)} className="rounded-lg border px-4 py-2">
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
