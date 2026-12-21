# EA FC 26 — Classificador de Posição (Front-end)

Interface web acessível em **React + TypeScript + Vite** para testar a API de classificação de macro-posição de jogadores do EA FC 26 (`FWD`, `MID`, `DEF`).

## Funcionalidades

- Verificação automática de disponibilidade da API (`GET /health`) com botão de reconexão.
- Formulário com sliders e campos numéricos sincronizados (0 a 99) para os 6 atributos: `PAC`, `SHO`, `PAS`, `DRI`, `DEF`, `PHY`.
- Presets rápidos (**Atacante**, **Meia**, **Zagueiro**) e restauração ao padrão.
- Histórico das últimas classificações com opção de reaplicar valores.
- **Acessibilidade:** skip link, landmarks semânticos, labels e descrições via `aria-describedby`, anúncios com `aria-live` (`role="status"` e `role="alert"`), foco visível (`:focus-visible`) e suporte a `prefers-reduced-motion`.

## Stack e Pré-requisitos

- **Node.js** `>= 18`
- **npm**
- **React**, **TypeScript**, **Vite**

## Estrutura do Projeto

```text
mvp-qualidade-seguranca-web/
├── src/
│   ├── assets/
│   │   └── ea-fc-logo.png         # Logo exibida no cabeçalho
│   ├── types/
│   │   └── classifier.ts          # Tipagem do contrato com a API FastAPI
│   ├── App.tsx
│   ├── App.css
│   └── vite-env.d.ts
├── .env.local                     # Variável VITE_API_URL (não versionar)
├── vite.config.ts
├── package.json
└── README.md
```

## Configuração

1. Entre na pasta do front-end e instale as dependências:
   ```powershell
   cd mvp-qualidade-seguranca-web
   npm install
   ```

2. Adicione a imagem da logo em:
   ```text
   src/assets/ea-fc-logo.png
   ```
   *(O arquivo é importado diretamente em `src/App.tsx` como `import eaFcLogo from "./assets/ea-fc-logo.png";`.)*

3. Configure a URL do back-end criando o arquivo `.env.local` na raiz do projeto:
   ```env
   VITE_API_URL=http://127.0.0.1:8000
   ```
   *(Se não for definido, o app usa `http://127.0.0.1:8000` por padrão.)*

## Executando em Desenvolvimento

1. Garanta que o back-end FastAPI esteja rodando em `http://127.0.0.1:8000`.
2. Suba o servidor Vite:
   ```powershell
   npm run dev
   ```
3. Abra `http://localhost:5173` no navegador.

> **Porta alternativa:** se a `5173` estiver ocupada, o Vite pode subir na `5174`. Para fixar a porta, defina `server: { port: 5173, strictPort: true }` em `vite.config.ts` ou rode `npm run dev -- --port 3000`.

## Build de Produção

```powershell
npm run build
npm run preview
```

## Problemas Comuns

- **Badge "API indisponível":** confirme se o servidor `uvicorn` está rodando na porta `8000` e se `VITE_API_URL` no `.env.local` aponta para o endereço correto (reinicie o `npm run dev` após alterar o `.env.local`).
- **Erro de CORS no DevTools:** verifique se a origem do Vite (`http://localhost:5173` ou `http://127.0.0.1:5173`) está liberada no `CORSMiddleware` do back-end.
- **Erro de import da imagem no TypeScript:** confirme que `src/vite-env.d.ts` contém `/// <reference types="vite/client" />`.