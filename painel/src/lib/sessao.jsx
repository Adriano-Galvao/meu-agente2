import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase.js';

const SessaoContext = createContext({ sessao: null, carregando: true });

export function SessaoProvider({ children }) {
  const [sessao, setSessao] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      setCarregando(false);
    });
    const { data: escuta } = supabase.auth.onAuthStateChange((_evento, novaSessao) => {
      setSessao(novaSessao);
    });
    return () => escuta.subscription.unsubscribe();
  }, []);

  return (
    <SessaoContext.Provider value={{ sessao, carregando }}>
      {children}
    </SessaoContext.Provider>
  );
}

export function useSessao() {
  return useContext(SessaoContext);
}
