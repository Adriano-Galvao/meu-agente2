import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useSessao } from '../lib/sessao.jsx';

export default function Login() {
  const { sessao } = useSessao();
  const [email, setEmail] = useState('demo@painel.com');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (sessao) return <Navigate to="/" replace />;

  async function entrar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setErro('');
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) setErro('E-mail ou senha inválidos.');
    setEnviando(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-azul-900 to-azul-600 p-4">
      <form onSubmit={entrar} className="w-full max-w-sm space-y-5 rounded-2xl bg-white p-8 shadow-xl">
        <div>
          <h1 className="text-2xl font-bold text-azul-900">Painel do Plano</h1>
          <p className="text-sm text-slate-500">Ambiente simulado para aula. Dados fictícios.</p>
        </div>
        <label className="block text-sm font-medium">
          E-mail
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-azul-500 focus:outline-none"
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Senha
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-azul-500 focus:outline-none"
            required
          />
        </label>
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-lg bg-azul-600 py-2 font-semibold text-white hover:bg-azul-700 disabled:opacity-60"
        >
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}
