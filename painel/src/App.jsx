import { Navigate, Route, Routes } from 'react-router-dom';
import { useSessao } from './lib/sessao.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Beneficiarios from './pages/Beneficiarios.jsx';
import Inadimplencia from './pages/Inadimplencia.jsx';
import Exames from './pages/Exames.jsx';
import Assistente from './pages/Assistente.jsx';
import Documentacao from './pages/Documentacao.jsx';

function RotaPrivada({ children }) {
  const { sessao, carregando } = useSessao();
  if (carregando) return <p className="p-8 text-slate-500">Carregando...</p>;
  if (!sessao) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RotaPrivada>
            <Layout />
          </RotaPrivada>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/beneficiarios" element={<Beneficiarios />} />
        <Route path="/inadimplencia" element={<Inadimplencia />} />
        <Route path="/exames" element={<Exames />} />
        <Route path="/assistente" element={<Assistente />} />
        <Route path="/documentacao" element={<Documentacao />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
