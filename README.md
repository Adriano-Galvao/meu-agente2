# meu-agente

Projeto da aula Ipasgo, Módulo 1 (Criação de agentes de IA).

Estrutura:

- `painel/`: plataforma em React + Vite + Tailwind, conectada ao Supabase.

Dados 100% fictícios. Nenhuma chave real fica versionada: o `.env` está no `.gitignore`.

## Como rodar o painel

```bash
cd painel
cp .env.example .env   # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

Login de demonstração: `demo@painel.com` / `Painel@2026`.
