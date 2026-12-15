import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Pagamentos from "@/pages/Pagamentos";

// Regressão: a tela de Contas a Receber ficou em branco em produção porque uma
// IIFE declarada no topo do componente lia uma const declarada 200 linhas
// abaixo — ReferenceError de temporal dead zone a cada render.
//
// Typecheck não pega (a leitura está dentro de uma função, que em tese poderia
// ser chamada depois) e os outros testes não renderizam a página. Este monta o
// componente de verdade, que é a única forma de flagrar essa classe de erro.

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    token: "t",
    user: { id_usuario: 1, login: "teste", id_empresa: 1, user_master: true },
    logout: vi.fn(),
  }),
}));

// next-themes toca em matchMedia, que o jsdom não traz.
vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: vi.fn() }),
}));

function mockFetchVazio() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const u = String(url);
      // Listagens devolvem coleção vazia; o resto, objeto vazio.
      const vazio = u.includes("/api/pagamentos") || u.includes("/api/contas") || u.includes("/api/loteamentos");
      return {
        ok: true,
        status: 200,
        json: async () => (vazio ? [] : {}),
      };
    }),
  );
}

function renderPagina() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={["/pagamentos"]}>
        <Pagamentos />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.unstubAllGlobals();
  if (!window.matchMedia) {
    window.matchMedia = ((q: string) => ({
      matches: false,
      media: q,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
  }
});

describe("Contas a Receber — renderiza sem quebrar", () => {
  it("monta a página sem lançar", () => {
    mockFetchVazio();
    expect(() => renderPagina()).not.toThrow();
  });

  it("mostra o título da tela", async () => {
    mockFetchVazio();
    renderPagina();
    // Aparece também no menu lateral, por isso findAll.
    expect((await screen.findAllByText("Contas a Receber")).length).toBeGreaterThan(0);
    expect(
      await screen.findByText("Recebimento de parcelas por cliente, loteamento ou lote"),
    ).toBeInTheDocument();
  });

  it("mostra as duas abas de navegação", async () => {
    mockFetchVazio();
    renderPagina();
    expect(await screen.findByText("Visão geral")).toBeInTheDocument();
    expect(screen.getByText("Buscar cliente")).toBeInTheDocument();
  });
});
