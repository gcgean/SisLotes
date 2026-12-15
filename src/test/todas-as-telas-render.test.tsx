import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import Dashboard from "@/pages/Dashboard";
import Clientes from "@/pages/Clientes";
import Loteamentos from "@/pages/Loteamentos";
import Lotes from "@/pages/Lotes";
import Vendas from "@/pages/Vendas";
import Pagamentos from "@/pages/Pagamentos";
import Despesas from "@/pages/Despesas";
import Relatorios from "@/pages/Relatorios";
import Planos from "@/pages/Planos";
import Sugestoes from "@/pages/Sugestoes";
import Configuracoes from "@/pages/Configuracoes";
import Auditoria from "@/pages/Auditoria";
import Admin from "@/pages/Admin";
import Login from "@/pages/Login";
import PrimeiroAcesso from "@/pages/PrimeiroAcesso";
import NotFound from "@/pages/NotFound";

// Rede de segurança contra tela em branco.
//
// Duas vezes uma tela quebrou em produção por erro que só aparece em runtime:
// um Select usado sem import (Configurações) e uma IIFE lendo uma const
// declarada abaixo (Contas a Receber). Nos dois casos typecheck, build e os
// testes passaram — porque nenhum deles montava a página.
//
// Aqui cada tela é montada de verdade, com a API devolvendo vazio. Não testa
// regra de negócio: testa que a tela aparece em vez de quebrar.

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    token: "t",
    user: { id_usuario: 1, login: "gcgean", id_empresa: 1, user_master: true },
    logout: vi.fn(),
    login: vi.fn(),
  }),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

/** API devolve coleção vazia para listagens e objeto vazio para o resto. */
function mockApiVazia() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const u = String(url);
      const ehLista =
        /\/api\/(pagamentos|clientes|loteamentos|lotes|vendas|contas|despesas|usuarios|auditoria|sugestoes|relatorios|admin)/.test(u) &&
        !/minha|status|kpis|license|planos-disponiveis/.test(u);
      return { ok: true, status: 200, json: async () => (ehLista ? [] : {}) };
    }),
  );
}

function montar(Pagina: React.ComponentType, rota: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[rota]}>
        <Pagina />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const TELAS: [string, React.ComponentType, string][] = [
  ["Dashboard", Dashboard, "/"],
  ["Clientes", Clientes, "/clientes"],
  ["Loteamentos", Loteamentos, "/loteamentos"],
  ["Lotes", Lotes, "/lotes"],
  ["Vendas", Vendas, "/vendas"],
  ["Contas a Receber", Pagamentos, "/pagamentos"],
  ["Financeiro / Despesas", Despesas, "/despesas"],
  ["Relatórios", Relatorios, "/relatorios"],
  ["Planos", Planos, "/planos"],
  ["Sugestões", Sugestoes, "/sugestoes"],
  ["Configurações", Configuracoes, "/configuracoes"],
  ["Auditoria", Auditoria, "/auditoria"],
  ["Admin", Admin, "/admin"],
  ["Login", Login, "/login"],
  ["Primeiro acesso", PrimeiroAcesso, "/primeiro-acesso"],
  ["404", NotFound, "/rota-que-nao-existe"],
];

beforeEach(() => {
  vi.unstubAllGlobals();
  if (!window.matchMedia) {
    window.matchMedia = ((q: string) => ({
      matches: false, media: q, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  }
});

afterEach(() => cleanup());

describe("todas as telas montam sem quebrar", () => {
  for (const [nome, Pagina, rota] of TELAS) {
    it(`${nome} (${rota})`, () => {
      mockApiVazia();
      expect(() => montar(Pagina, rota)).not.toThrow();
    });
  }
});
