import { NavLink, Outlet } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';

const links = [
  { to: '/', rotulo: 'Dashboard' },
  { to: '/beneficiarios', rotulo: 'Beneficiários' },
  { to: '/inadimplencia', rotulo: 'Inadimplência' },
  { to: '/exames', rotulo: 'Exames' },
  { to: '/assistente', rotulo: 'Assistente' },
  { to: '/documentacao', rotulo: 'Documentação da API' },
];

export default function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 flex-col bg-azul-900 p-5 text-white">
        <div className="mb-8">
          <p className="text-lg font-bold">Painel do Plano</p>
          <p className="text-xs text-azul-100/70">Simulação, dados fictícios</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-white text-azul-900 font-semibold' : 'text-azul-100 hover:bg-azul-700'}`
              }
            >
              {l.rotulo}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => supabase.auth.signOut()}
          className="mt-6 rounded-lg border border-azul-100/40 px-3 py-2 text-sm hover:bg-azul-700"
        >
          Sair
        </button>
      </aside>
      <main className="flex-1 p-8">
        <Outlet />
      </main>
    </div>
  );
}
