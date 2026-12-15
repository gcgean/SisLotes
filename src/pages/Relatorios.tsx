import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Download, BarChart3, DollarSign, Users, Calendar, Printer, TrendingUp, AlertTriangle, LineChart, PieChart, ClipboardList } from "lucide-react";
import { useLicenseFeatures } from "@/hooks/useLicenseFeatures";
import { formatDateBR } from "@/lib/date-br";
import { LoteamentoCombobox } from "@/components/ui/loteamento-combobox";
import { LoteamentoMultiCombobox } from "@/components/ui/loteamento-multi-combobox";
import { LoteMultiCombobox } from "@/components/ui/lote-multi-combobox";
import { useSearchParams } from "react-router-dom";
import { AgingReport } from "@/components/financeiro/AgingReport";

function getAuthHeaders() {
  const token = window.localStorage.getItem("token");
  if (!token) return {};
  return {
    Authorization: `Bearer ${token}`,
  };
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

const parseDateBR = (value: string) => {
  if (!value) return null;
  // Aceita apenas formato DD/MM/AAAA (4 dígitos de ano)
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return null;

  const [dStr, mStr, yStr] = value.split("/");
  const d = Number(dStr);
  const m = Number(mStr);
  const y = Number(yStr);

  if (!d || !m || !y) return null;

  const date = new Date(y, m - 1, d);
  if (Number.isNaN(date.getTime())) return null;
  return date;
};

const toIsoFromBr = (value: string) => {
  const d = parseDateBR(value);
  if (!d) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const monthNames = [
  "",
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const reportTypes = [
  {
    id: "entradas",
    title: "Entradas por Loteamento",
    description: "Resumo de entradas recebidas por loteamento no ano selecionado",
    icon: BarChart3,
  },
  {
    id: "enderecos",
    title: "Endereços para Carnê",
    description: "Lista de endereços dos clientes para emissão de carnês",
    icon: FileText,
  },
  {
    id: "atraso",
    title: "Títulos em Atraso",
    description: "Listagem completa de títulos vencidos e não pagos",
    icon: Calendar,
  },
  {
    id: "total-conta",
    title: "Total por Conta",
    description: "Totais recebidos agrupados por conta bancária",
    icon: DollarSign,
  },
  {
    id: "juros",
    title: "Juros Recebidos",
    description: "Relatório de juros e multas recebidos no período",
    icon: DollarSign,
  },
  {
    id: "clientes-loteamento",
    title: "Clientes por Loteamento",
    description: "Clientes de cada loteamento com número do lote",
    icon: Users,
  },
  {
    id: "dividas-lote",
    title: "Dívidas por Lote",
    description: "Dívida em aberto por lote, no valor original e corrigido pelos encargos",
    icon: AlertTriangle,
  },
  {
    id: "posicao-cliente",
    title: "Posição por Cliente",
    description: "Todo mundo que comprou no período: total contratado e quanto já pagou",
    icon: Users,
  },
  {
    id: "resultado-loteamento",
    title: "Resultado por Loteamento",
    description: "Receita menos despesas de obra — margem de cada empreendimento",
    icon: TrendingUp,
  },
  {
    id: "contas-pagar",
    title: "Contas a Pagar",
    description: "Parcelas de despesas em aberto, com destaque para as atrasadas",
    icon: AlertTriangle,
  },
  {
    id: "fluxo-caixa",
    title: "Fluxo de Caixa",
    description: "Entradas x saídas por mês, com saldo do período",
    icon: LineChart,
  },
  {
    id: "despesas-categoria",
    title: "Despesas por Categoria",
    description: "Quanto foi gasto em cada categoria de despesa",
    icon: PieChart,
  },
  {
    id: "dre-mensal",
    title: "DRE Mensal",
    description: "Receita menos despesas por natureza, mês a mês — geral ou por loteamento",
    icon: ClipboardList,
  },
  {
    id: "aging",
    title: "Aging Financeiro",
    description: "Contas a pagar e a receber vencidas por faixa de atraso",
    icon: AlertTriangle,
  },
];

interface Loteamento {
  id_loteamento: number;
  nome: string;
}

interface EntradasPorLoteamento {
  id_loteamento: number;
  loteamento: string;
  jan: number;
  fev: number;
  mar: number;
  abr: number;
   mai: number;
   jun: number;
   jul: number;
   ago: number;
   set: number;
   out: number;
   nov: number;
   dez: number;
  total: number;
}

interface TituloEmAtraso {
  id_pagamento: number;
  cliente: string;
  lote: string;
  parcela: string;
  vencimento: string;
  valor: number;
  diasAtraso: number;
  multa: number;
  juros: number;
  total: number;
}

interface DividaPorLoteItem {
  id_lote: number;
  loteamento: string;
  cliente: string;
  loteLabel: string;
  parcelas: number;
  parcelasAtrasadas: number;
  valorOriginal: number;
  multa: number;
  juros: number;
  encargos: number;
  valorCorrigido: number;
}

interface DividasPorLoteResposta {
  itens: DividaPorLoteItem[];
  totais: {
    valorOriginal: number;
    multa: number;
    juros: number;
    encargos: number;
    valorCorrigido: number;
    parcelas: number;
    qtdLotes: number;
  };
  config: {
    multa_percentual: number;
    juros_tipo: string;
    juros_percentual_dia: number;
    juros_valor_dia: number;
    carencia_dias: number;
  };
}

const DIVIDAS_LOTE_VAZIO: DividasPorLoteResposta = {
  itens: [],
  totais: { valorOriginal: 0, multa: 0, juros: 0, encargos: 0, valorCorrigido: 0, parcelas: 0, qtdLotes: 0 },
  config: { multa_percentual: 0, juros_tipo: "percentual", juros_percentual_dia: 0, juros_valor_dia: 0, carencia_dias: 0 },
};

interface LoteOpcao {
  id_lote: number;
  id_loteamento?: number | null;
  quadra: string;
  lote: string;
  loteamento?: string | null;
}

interface PosicaoClienteItem {
  id_venda: number;
  id_cliente: number;
  cliente: string;
  cpf: string | null;
  loteamento: string;
  lote: string;
  dataVenda: string;
  status: string;
  totalContratado: number;
  totalPago: number;
  saldoDevedor: number;
  totalAtrasado: number;
  totalAVencer: number;
  qtdParcelas: number;
  qtdPagas: number;
  percentualPago: number;
  quitado: boolean;
}

interface PosicaoClienteResposta {
  itens: PosicaoClienteItem[];
  totais: {
    totalContratado: number;
    totalPago: number;
    saldoDevedor: number;
    totalAtrasado: number;
    totalAVencer: number;
    percentualPago: number;
    qtdVendas: number;
    qtdClientes: number;
    qtdQuitadas: number;
  };
}

const POSICAO_CLIENTE_VAZIO: PosicaoClienteResposta = {
  itens: [],
  totais: {
    totalContratado: 0,
    totalPago: 0,
    saldoDevedor: 0,
    totalAtrasado: 0,
    totalAVencer: 0,
    percentualPago: 0,
    qtdVendas: 0,
    qtdClientes: 0,
    qtdQuitadas: 0,
  },
};

interface EnderecoCarne {
  id_cliente: number;
  nome: string;
  telefone: string;
  endereco: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  complemento: string;
  quadra: string;
  lote: string;
  loteamento: string;
}

interface ClientePorLoteamento {
  id_loteamento: number;
  loteamento: string;
  id_cliente: number;
  cliente: string;
  quadra: string;
  lote: string;
}

interface TotalPorConta {
  id_conta: number;
  apelido: string;
  titular: string;
  agencia: string;
  conta: string;
  qtdPagamentos: number;
  total: number;
}

interface ContaRelatorio {
  id_conta: number;
  apelido: string;
  titular: string;
  agencia: string;
  conta: string;
}

interface JurosMes {
  mes: number;
  total: number;
}

interface JurosRecebidos {
  id_conta: number;
  titular: string;
  agencia: string;
  conta: string;
  meses: JurosMes[];
  totalGeral: number;
}

interface ResultadoLoteamento {
  id_loteamento: number;
  loteamento: string;
  receita: number;
  despesas: number;
  resultado: number;
}

interface DespesaEmAberto {
  id_despesa_parcela: number;
  descricao: string;
  loteamento: string;
  categoria: string;
  fornecedor: string;
  parcela: string;
  vencimento: string;
  valor: number;
  diasAtraso: number;
}

interface FluxoCaixaMes {
  mes: string;
  entradas: number;
  saidas: number;
  saldo: number;
}

interface DespesaPorCategoria {
  id_categoria: number;
  categoria: string;
  grupo: string;
  qtdDespesas: number;
  valorTotal: number;
  valorPago: number;
}

interface DreMes {
  mes: string;
  receita: number;
  receitaPorGrupo: Record<string, number>;
  despesasPorGrupo: Record<string, number>;
  despesasTotal: number;
  resultado: number;
}

const Relatorios = () => {
  const { canExportCsv, canExportPdf } = useLicenseFeatures();
  const [searchParams, setSearchParams] = useSearchParams();
  const reportParam = searchParams.get("r");
  const selectedReport = reportTypes.some((report) => report.id === reportParam) ? reportParam : null;
  const selecionarRelatorio = (report: string | null) => {
    setSearchParams(report ? { r: report } : {}, { replace: false });
  };
  const [ano] = useState("2026");

  const defaultDataIni = (() => {
    const hoje = new Date();
    const inicioAno = new Date(hoje.getFullYear(), 0, 1);
    return formatDateBR(inicioAno);
  })();
  const defaultDataFim = formatDateBR(new Date());

  const [loteamentoIdInput, setLoteamentoIdInput] = useState<string>("all");
  const [dataIniInput, setDataIniInput] = useState(defaultDataIni);
  const [dataFimInput, setDataFimInput] = useState(defaultDataFim);

  const [diasAtrasoInput, setDiasAtrasoInput] = useState("1");
  const [clienteInput, setClienteInput] = useState("");

   const currentYear = new Date().getFullYear();
   const [contaIdJurosInput, setContaIdJurosInput] = useState<string>("");
   const [anoJurosInput, setAnoJurosInput] = useState(String(currentYear));

  const [loteamentoId, setLoteamentoId] = useState<string>("all");
  const [dataIni, setDataIni] = useState(defaultDataIni);
  const [dataFim, setDataFim] = useState(defaultDataFim);

  const [diasAtraso, setDiasAtraso] = useState("1");
  const [cliente, setCliente] = useState("");

  const [contaIdJuros, setContaIdJuros] = useState<string>("");
  const [anoJuros, setAnoJuros] = useState(String(currentYear));

  const [hasSearchedEntradas, setHasSearchedEntradas] = useState(() => selectedReport === "entradas");
  const [hasSearchedAtraso, setHasSearchedAtraso] = useState(() => selectedReport === "atraso");
  const [hasSearchedEnderecos, setHasSearchedEnderecos] = useState(() => selectedReport === "enderecos");
  const [hasSearchedTotalConta, setHasSearchedTotalConta] = useState(() => selectedReport === "total-conta");
  const [hasSearchedJuros, setHasSearchedJuros] = useState(false);
  const [hasSearchedClientesLoteamento, setHasSearchedClientesLoteamento] = useState(() => selectedReport === "clientes-loteamento");
  const [hasSearchedResultadoLoteamento, setHasSearchedResultadoLoteamento] = useState(() => selectedReport === "resultado-loteamento");
  const [hasSearchedContasPagar, setHasSearchedContasPagar] = useState(() => selectedReport === "contas-pagar");
  const [hasSearchedFluxoCaixa, setHasSearchedFluxoCaixa] = useState(() => selectedReport === "fluxo-caixa");
  const [hasSearchedDespesasCategoria, setHasSearchedDespesasCategoria] = useState(() => selectedReport === "despesas-categoria");
  const [hasSearchedDreMensal, setHasSearchedDreMensal] = useState(() => selectedReport === "dre-mensal");
  const [hasSearchedPosicaoCliente, setHasSearchedPosicaoCliente] = useState(() => selectedReport === "posicao-cliente");
  const [hasSearchedDividasLote, setHasSearchedDividasLote] = useState(() => selectedReport === "dividas-lote");
  // Lotes marcados no filtro; vazio = todos.
  const [loteamentosSelecionadosInput, setLoteamentosSelecionadosInput] = useState<number[]>([]);
  const [loteamentosSelecionados, setLoteamentosSelecionados] = useState<number[]>([]);
  const [lotesSelecionadosInput, setLotesSelecionadosInput] = useState<number[]>([]);
  const [lotesSelecionados, setLotesSelecionados] = useState<number[]>([]);
  const [soAtrasadasLoteInput, setSoAtrasadasLoteInput] = useState(false);
  const [soAtrasadasLote, setSoAtrasadasLote] = useState(false);

  const [apenasAtrasoInput, setApenasAtrasoInput] = useState(false);
  const [apenasAtraso, setApenasAtraso] = useState(false);

  const [situacaoPosicaoInput, setSituacaoPosicaoInput] = useState<"todos" | "quitados" | "em_aberto">("todos");
  const [situacaoPosicao, setSituacaoPosicao] = useState<"todos" | "quitados" | "em_aberto">("todos");

  useEffect(() => {
    if (!selectedReport) return;
    if (selectedReport === "entradas") setHasSearchedEntradas(true);
    else if (selectedReport === "atraso") setHasSearchedAtraso(true);
    else if (selectedReport === "enderecos") setHasSearchedEnderecos(true);
    else if (selectedReport === "total-conta") setHasSearchedTotalConta(true);
    else if (selectedReport === "clientes-loteamento") setHasSearchedClientesLoteamento(true);
    else if (selectedReport === "resultado-loteamento") setHasSearchedResultadoLoteamento(true);
    else if (selectedReport === "contas-pagar") setHasSearchedContasPagar(true);
    else if (selectedReport === "fluxo-caixa") setHasSearchedFluxoCaixa(true);
    else if (selectedReport === "despesas-categoria") setHasSearchedDespesasCategoria(true);
    else if (selectedReport === "dre-mensal") setHasSearchedDreMensal(true);
    else if (selectedReport === "posicao-cliente") setHasSearchedPosicaoCliente(true);
    else if (selectedReport === "dividas-lote") setHasSearchedDividasLote(true);
  }, [selectedReport]);

  const [pageEntradas, setPageEntradas] = useState(1);
  const [pageAtraso, setPageAtraso] = useState(1);
  const [pageEnderecos, setPageEnderecos] = useState(1);
  const [pageTotalConta, setPageTotalConta] = useState(1);
  const [pageContasPagar, setPageContasPagar] = useState(1);
  const [pagePosicaoCliente, setPagePosicaoCliente] = useState(1);

  const printRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPageEntradas(1);
    setPageAtraso(1);
    setPageEnderecos(1);
    setPageTotalConta(1);
    setPageContasPagar(1);
    setPagePosicaoCliente(1);
  }, [ano, loteamentoId, dataIni, dataFim, diasAtraso, cliente, situacaoPosicao, selectedReport]);

  const { data: loteamentosData = [], isLoading: carregandoLoteamentos } = useQuery<Loteamento[]>({
    queryKey: ["loteamentos"],
    queryFn: async () => {
      const response = await fetch("/api/loteamentos", {
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error("Erro ao carregar loteamentos");
      }

      return response.json();
    },
    enabled:
      selectedReport === "entradas" ||
      selectedReport === "enderecos" ||
      selectedReport === "atraso" ||
      selectedReport === "clientes-loteamento" ||
      selectedReport === "resultado-loteamento" ||
      selectedReport === "contas-pagar" ||
      selectedReport === "despesas-categoria" ||
      selectedReport === "dre-mensal" ||
      selectedReport === "dividas-lote",
  });

  const { data: contasData = [] } = useQuery<ContaRelatorio[]>({
    queryKey: ["contas"],
    queryFn: async () => {
      const response = await fetch("/api/contas", {
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error("Erro ao carregar contas");
      }

      return response.json();
    },
    enabled: selectedReport === "juros" || selectedReport === "total-conta",
  });

  const { data: entradasData = [], isLoading: loadingEntradas } = useQuery<EntradasPorLoteamento[]>({
    queryKey: ["relatorios", "entradas-por-loteamento", loteamentoId, dataIni, dataFim],
    queryFn: async () => {
      const params = new URLSearchParams();
      const fromIso = toIsoFromBr(dataIni);
      const toIso = toIsoFromBr(dataFim);
      if (fromIso) params.set("from", fromIso);
      if (toIso) params.set("to", toIso);
      if (loteamentoId !== "all") {
        params.set("id_loteamento", loteamentoId);
      }
      const response = await fetch(`/api/relatorios/entradas-por-loteamento?${params.toString()}`, {
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error("Erro ao carregar relatório de entradas por loteamento");
      }

      return response.json();
    },
    enabled: selectedReport === "entradas" && hasSearchedEntradas,
  });

  const { data: atrasadosData = [], isLoading: loadingAtrasados } = useQuery<TituloEmAtraso[]>({
    queryKey: ["relatorios", "titulos-em-atraso", dataIni, dataFim, loteamentoId, diasAtraso, cliente],
    queryFn: async () => {
      const params = new URLSearchParams();
      const fromIso = toIsoFromBr(dataIni);
      const toIso = toIsoFromBr(dataFim);
      if (fromIso) params.set("from", fromIso);
      if (toIso) params.set("to", toIso);
      if (diasAtraso.trim() !== "") params.set("dias_atraso", diasAtraso.trim());
      if (loteamentoId !== "all") params.set("id_loteamento", loteamentoId);
      if (cliente.trim() !== "") params.set("cliente", cliente.trim());

      const response = await fetch(`/api/relatorios/titulos-em-atraso?${params.toString()}`, {
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error("Erro ao carregar relatório de títulos em atraso");
      }

      return response.json();
    },
    enabled: selectedReport === "atraso" && hasSearchedAtraso,
  });

  const { data: lotesDisponiveis = [], isLoading: carregandoLotes } = useQuery<LoteOpcao[]>({
    queryKey: ["relatorios", "lotes-opcoes"],
    enabled: selectedReport === "dividas-lote",
    queryFn: async () => {
      const r = await fetch("/api/lotes?limit=2000", { headers: { ...getAuthHeaders() } });
      if (!r.ok) return [];
      const data = await r.json();
      return Array.isArray(data) ? data : (data?.data ?? []);
    },
  });

  const { data: dividasLoteData = DIVIDAS_LOTE_VAZIO, isLoading: loadingDividasLote } =
    useQuery<DividasPorLoteResposta>({
      queryKey: ["relatorios", "dividas-por-lote", lotesSelecionados, loteamentosSelecionados, soAtrasadasLote],
      queryFn: async () => {
        const params = new URLSearchParams();
        lotesSelecionados.forEach((id) => params.append("id_lote", String(id)));
        loteamentosSelecionados.forEach((id) => params.append("id_loteamento", String(id)));
        if (soAtrasadasLote) params.set("somente_atrasadas", "true");

        const response = await fetch(`/api/relatorios/dividas-por-lote?${params.toString()}`, {
          headers: { ...getAuthHeaders() },
        });
        if (!response.ok) throw new Error("Erro ao carregar dividas por lote");
        return response.json();
      },
      enabled: selectedReport === "dividas-lote" && hasSearchedDividasLote,
    });

  const { data: posicaoClienteData = POSICAO_CLIENTE_VAZIO, isLoading: loadingPosicaoCliente } =
    useQuery<PosicaoClienteResposta>({
      queryKey: ["relatorios", "posicao-por-cliente", dataIni, dataFim, loteamentoId, cliente, situacaoPosicao],
      queryFn: async () => {
        const params = new URLSearchParams();
        const fromIso = toIsoFromBr(dataIni);
        const toIso = toIsoFromBr(dataFim);
        if (fromIso) params.set("from", fromIso);
        if (toIso) params.set("to", toIso);
        if (loteamentoId !== "all") params.set("id_loteamento", loteamentoId);
        if (cliente.trim() !== "") params.set("cliente", cliente.trim());
        if (situacaoPosicao !== "todos") params.set("situacao", situacaoPosicao);

        const response = await fetch(`/api/relatorios/posicao-por-cliente?${params.toString()}`, {
          headers: { ...getAuthHeaders() },
        });

        if (!response.ok) {
          throw new Error("Erro ao carregar relatório de posição por cliente");
        }

        return response.json();
      },
      enabled: selectedReport === "posicao-cliente" && hasSearchedPosicaoCliente,
    });

  const { data: enderecosCarneData = [], isLoading: loadingEnderecosCarne } = useQuery<EnderecoCarne[]>({
    queryKey: ["relatorios", "enderecos-carne", loteamentoId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (loteamentoId !== "all") {
        params.set("id_loteamento", loteamentoId);
      }

      const response = await fetch(`/api/relatorios/enderecos-carne?${params.toString()}`, {
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error("Erro ao carregar relatório de endereços para carnê");
      }

      return response.json();
    },
    enabled: selectedReport === "enderecos" && hasSearchedEnderecos,
  });

  const { data: clientesLoteamentoData = [], isLoading: loadingClientesLoteamento } = useQuery<ClientePorLoteamento[]>({
    queryKey: ["relatorios", "clientes-por-loteamento", loteamentoId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (loteamentoId !== "all") {
        params.set("id_loteamento", loteamentoId);
      }

      const response = await fetch(`/api/relatorios/clientes-por-loteamento?${params.toString()}`, {
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error("Erro ao carregar relatório de clientes por loteamento");
      }

      return response.json();
    },
    enabled: selectedReport === "clientes-loteamento" && hasSearchedClientesLoteamento,
  });

  const { data: totalContaData = [], isLoading: loadingTotalConta } = useQuery<TotalPorConta[]>({
    queryKey: ["relatorios", "entradas-por-conta", dataIni, dataFim],
    queryFn: async () => {
      const params = new URLSearchParams();
      const fromIso = toIsoFromBr(dataIni);
      const toIso = toIsoFromBr(dataFim);
      if (fromIso) params.set("from", fromIso);
      if (toIso) params.set("to", toIso);

      const response = await fetch(`/api/relatorios/entradas-por-conta?${params.toString()}`, {
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error("Erro ao carregar relatório de entradas por conta");
      }

      return response.json();
    },
    enabled: selectedReport === "total-conta" && hasSearchedTotalConta,
  });

  const { data: jurosData, isLoading: loadingJuros } = useQuery<JurosRecebidos | null>({
    queryKey: ["relatorios", "juros-recebidos", contaIdJuros, anoJuros],
    queryFn: async () => {
      if (!contaIdJuros || !anoJuros) {
        return null;
      }

      const params = new URLSearchParams();
      params.set("id_conta", contaIdJuros);
      params.set("ano", anoJuros);

      const response = await fetch(`/api/relatorios/juros-recebidos?${params.toString()}`, {
        headers: {
          ...getAuthHeaders(),
        },
      });

      if (!response.ok) {
        throw new Error("Erro ao carregar relatório de juros recebidos");
      }

      return response.json();
    },
    enabled: selectedReport === "juros" && hasSearchedJuros && !!contaIdJuros && !!anoJuros,
  });

  const { data: resultadoLoteamentoData = [], isLoading: loadingResultadoLoteamento } = useQuery<ResultadoLoteamento[]>({
    queryKey: ["relatorios", "resultado-por-loteamento", loteamentoId, dataIni, dataFim],
    queryFn: async () => {
      const params = new URLSearchParams();
      const fromIso = toIsoFromBr(dataIni);
      const toIso = toIsoFromBr(dataFim);
      if (fromIso) params.set("from", fromIso);
      if (toIso) params.set("to", toIso);
      if (loteamentoId !== "all") params.set("id_loteamento", loteamentoId);

      const response = await fetch(`/api/relatorios/resultado-por-loteamento?${params.toString()}`, {
        headers: { ...getAuthHeaders() },
      });
      if (!response.ok) throw new Error("Erro ao carregar relatório de resultado por loteamento");
      return response.json();
    },
    enabled: selectedReport === "resultado-loteamento" && hasSearchedResultadoLoteamento,
  });

  const { data: contasPagarData = [], isLoading: loadingContasPagar } = useQuery<DespesaEmAberto[]>({
    queryKey: ["relatorios", "despesas-em-aberto", loteamentoId, dataIni, dataFim, apenasAtraso],
    queryFn: async () => {
      const params = new URLSearchParams();
      const fromIso = toIsoFromBr(dataIni);
      const toIso = toIsoFromBr(dataFim);
      if (fromIso) params.set("from", fromIso);
      if (toIso) params.set("to", toIso);
      if (loteamentoId !== "all") params.set("id_loteamento", loteamentoId);
      if (apenasAtraso) params.set("apenas_atraso", "true");

      const response = await fetch(`/api/relatorios/despesas-em-aberto?${params.toString()}`, {
        headers: { ...getAuthHeaders() },
      });
      if (!response.ok) throw new Error("Erro ao carregar relatório de contas a pagar");
      return response.json();
    },
    enabled: selectedReport === "contas-pagar" && hasSearchedContasPagar,
  });

  const { data: fluxoCaixaData = [], isLoading: loadingFluxoCaixa } = useQuery<FluxoCaixaMes[]>({
    queryKey: ["relatorios", "fluxo-de-caixa", dataIni, dataFim],
    queryFn: async () => {
      const params = new URLSearchParams();
      const fromIso = toIsoFromBr(dataIni);
      const toIso = toIsoFromBr(dataFim);
      if (fromIso) params.set("from", fromIso);
      if (toIso) params.set("to", toIso);

      const response = await fetch(`/api/relatorios/fluxo-de-caixa?${params.toString()}`, {
        headers: { ...getAuthHeaders() },
      });
      if (!response.ok) throw new Error("Erro ao carregar relatório de fluxo de caixa");
      return response.json();
    },
    enabled: selectedReport === "fluxo-caixa" && hasSearchedFluxoCaixa,
  });

  const { data: despesasCategoriaData = [], isLoading: loadingDespesasCategoria } = useQuery<DespesaPorCategoria[]>({
    queryKey: ["relatorios", "despesas-por-categoria", loteamentoId, dataIni, dataFim],
    queryFn: async () => {
      const params = new URLSearchParams();
      const fromIso = toIsoFromBr(dataIni);
      const toIso = toIsoFromBr(dataFim);
      if (fromIso) params.set("from", fromIso);
      if (toIso) params.set("to", toIso);
      if (loteamentoId !== "all") params.set("id_loteamento", loteamentoId);

      const response = await fetch(`/api/relatorios/despesas-por-categoria?${params.toString()}`, {
        headers: { ...getAuthHeaders() },
      });
      if (!response.ok) throw new Error("Erro ao carregar relatório de despesas por categoria");
      return response.json();
    },
    enabled: selectedReport === "despesas-categoria" && hasSearchedDespesasCategoria,
  });

  const { data: dreMensalData = [], isLoading: loadingDreMensal } = useQuery<DreMes[]>({
    queryKey: ["relatorios", "dre-mensal", loteamentoId, dataIni, dataFim],
    queryFn: async () => {
      const params = new URLSearchParams();
      const fromIso = toIsoFromBr(dataIni);
      const toIso = toIsoFromBr(dataFim);
      if (fromIso) params.set("from", fromIso);
      if (toIso) params.set("to", toIso);
      if (loteamentoId !== "all") params.set("id_loteamento", loteamentoId);

      const response = await fetch(`/api/relatorios/dre-mensal?${params.toString()}`, {
        headers: { ...getAuthHeaders() },
      });
      if (!response.ok) throw new Error("Erro ao carregar DRE mensal");
      return response.json();
    },
    enabled: selectedReport === "dre-mensal" && hasSearchedDreMensal,
  });
  const dreGrupos = Array.from(new Set(dreMensalData.flatMap((m) => Object.keys(m.despesasPorGrupo)))).sort();
  const dreReceitaGrupos = Array.from(new Set(dreMensalData.flatMap((m) => Object.keys(m.receitaPorGrupo)))).sort();

  const entradasPageSize = 20;
  const totalPagesEntradas = Math.max(1, Math.ceil(entradasData.length / entradasPageSize));
  const currentPageEntradas = Math.min(pageEntradas, totalPagesEntradas || 1);
  const entradasPage = entradasData.slice(
    (currentPageEntradas - 1) * entradasPageSize,
    currentPageEntradas * entradasPageSize,
  );

  // Lotes oferecidos no filtro: so os dos loteamentos marcados (vazio = todos).
  const lotesFiltradosPorLoteamento = (() => {
    const base =
      loteamentosSelecionadosInput.length === 0
        ? lotesDisponiveis
        : lotesDisponiveis.filter(
            (l) => l.id_loteamento != null && loteamentosSelecionadosInput.includes(l.id_loteamento),
          );
    // /api/lotes devolve o id do loteamento, não o nome. Sem ele, "Q.01 - L.13"
    // sozinho não diz de qual loteamento é quando há vários.
    const nomePorId = new Map(loteamentosData.map((lo) => [lo.id_loteamento, lo.nome]));
    return base.map((l) => ({
      ...l,
      loteamento: l.id_loteamento != null ? nomePorId.get(l.id_loteamento) ?? null : null,
    }));
  })();

  const posicaoClientePageSize = 50;
  const posicaoClienteItens = posicaoClienteData.itens;
  const totalPagesPosicaoCliente = Math.max(
    1,
    Math.ceil(posicaoClienteItens.length / posicaoClientePageSize),
  );
  const currentPagePosicaoCliente = Math.min(pagePosicaoCliente, totalPagesPosicaoCliente || 1);
  const posicaoClientePage = posicaoClienteItens.slice(
    (currentPagePosicaoCliente - 1) * posicaoClientePageSize,
    currentPagePosicaoCliente * posicaoClientePageSize,
  );

  const atrasoPageSize = 50;
  const totalPagesAtraso = Math.max(1, Math.ceil(atrasadosData.length / atrasoPageSize));
  const currentPageAtraso = Math.min(pageAtraso, totalPagesAtraso || 1);
  const atrasoPage = atrasadosData.slice(
    (currentPageAtraso - 1) * atrasoPageSize,
    currentPageAtraso * atrasoPageSize,
  );

  const enderecosPageSize = 30;
  const totalPagesEnderecos = Math.max(1, Math.ceil(enderecosCarneData.length / enderecosPageSize));
  const currentPageEnderecos = Math.min(pageEnderecos, totalPagesEnderecos || 1);
  const enderecosPage = enderecosCarneData.slice(
    (currentPageEnderecos - 1) * enderecosPageSize,
    currentPageEnderecos * enderecosPageSize,
  );

  const totalContaPageSize = 20;
  const totalPagesTotalConta = Math.max(
    1,
    Math.ceil(totalContaData.length / totalContaPageSize) || 1,
  );
  const currentPageTotalConta = Math.min(pageTotalConta, totalPagesTotalConta);
  const totalContaPage = totalContaData.slice(
    (currentPageTotalConta - 1) * totalContaPageSize,
    currentPageTotalConta * totalContaPageSize,
  );

  const contasPagarPageSize = 50;
  const totalPagesContasPagar = Math.max(1, Math.ceil(contasPagarData.length / contasPagarPageSize));
  const currentPageContasPagar = Math.min(pageContasPagar, totalPagesContasPagar || 1);
  const contasPagarPage = contasPagarData.slice(
    (currentPageContasPagar - 1) * contasPagarPageSize,
    currentPageContasPagar * contasPagarPageSize,
  );

  const canPrint =
    (selectedReport === "entradas" &&
      hasSearchedEntradas &&
      !loadingEntradas &&
      entradasData.length > 0) ||
    (selectedReport === "atraso" &&
      hasSearchedAtraso &&
      !loadingAtrasados &&
      atrasadosData.length > 0) ||
    (selectedReport === "enderecos" &&
      hasSearchedEnderecos &&
      !loadingEnderecosCarne &&
      enderecosCarneData.length > 0) ||
    (selectedReport === "total-conta" &&
      hasSearchedTotalConta &&
      !loadingTotalConta &&
      totalContaData.length > 0) ||
    (selectedReport === "juros" &&
      hasSearchedJuros &&
      !loadingJuros &&
      jurosData &&
      jurosData.meses.length > 0) ||
    (selectedReport === "clientes-loteamento" &&
      hasSearchedClientesLoteamento &&
      !loadingClientesLoteamento &&
      clientesLoteamentoData.length > 0) ||
    (selectedReport === "resultado-loteamento" &&
      hasSearchedResultadoLoteamento &&
      !loadingResultadoLoteamento &&
      resultadoLoteamentoData.length > 0) ||
    (selectedReport === "contas-pagar" &&
      hasSearchedContasPagar &&
      !loadingContasPagar &&
      contasPagarData.length > 0) ||
    (selectedReport === "fluxo-caixa" &&
      hasSearchedFluxoCaixa &&
      !loadingFluxoCaixa &&
      fluxoCaixaData.length > 0) ||
    (selectedReport === "despesas-categoria" &&
      hasSearchedDespesasCategoria &&
      !loadingDespesasCategoria &&
      despesasCategoriaData.length > 0) ||
    (selectedReport === "dre-mensal" &&
      hasSearchedDreMensal &&
      !loadingDreMensal &&
      dreMensalData.length > 0) ||
    (selectedReport === "posicao-cliente" &&
      hasSearchedPosicaoCliente &&
      !loadingPosicaoCliente &&
      posicaoClienteItens.length > 0) ||
    (selectedReport === "dividas-lote" &&
      hasSearchedDividasLote &&
      !loadingDividasLote &&
      dividasLoteData.itens.length > 0);

  const handlePrint = () => {
    if (!canExportPdf) return;
    if (!printRef.current) {
      return;
    }

    const content = printRef.current.innerHTML;
    const win = window.open("", "_blank", "width=1024,height=768");
    if (!win) {
      return;
    }

    win.document.open();
    win.document.write(`
      <html>
        <head>
          <title>Relatório</title>
          <meta charSet="utf-8" />
          <style>
            * { box-sizing: border-box; }
            body {
              font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
              padding: 24px;
              color: #000;
            }
            table {
              width: 100%;
              border-collapse: collapse;
            }
            th, td {
              padding: 4px 8px;
              font-size: 12px;
            }
            th {
              border-bottom: 1px solid #000;
              text-align: left;
            }
            .assinatura-cell {
              padding-top: 18px;
            }
            .assinatura-linha {
              border-top: 1px solid #000;
              width: 160px;
              margin: 8px auto 0 auto;
            }
            .assinatura-nome {
              text-align: center;
              margin-top: 4px;
            }
            h1, h2, h3 {
              margin: 0;
            }
            .text-center { text-align: center; }
            .btn-print {
              display: inline-block;
              margin-top: 16px;
              padding: 6px 16px;
              border: 1px solid #000;
              background: #f5f5f5;
              cursor: pointer;
            }
            @media print {
              .btn-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div id="print-content" contenteditable="true">
            ${content}
          </div>
          <button class="btn-print" onclick="this.style.display='none'; window.print();">Imprimir</button>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Relatórios</h1>
          <p className="text-sm text-muted-foreground mt-1">Geração de relatórios e consultas</p>
        </div>

        {!selectedReport ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {reportTypes.map((report, i) => (
              <button
                key={report.id}
                onClick={() => selecionarRelatorio(report.id)}
                className="glass-card rounded-lg p-5 text-left hover:border-primary/40 transition-all cursor-pointer animate-fade-in group"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="flex items-start gap-4">
                  <div className="p-2.5 rounded-lg bg-muted text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <report.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{report.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{report.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <Button variant="outline" size="sm" onClick={() => selecionarRelatorio(null)} className="w-fit">
                ← Voltar
              </Button>
              <div className="flex flex-wrap gap-2">
                {(selectedReport === "entradas" ||
                  selectedReport === "enderecos" ||
                  selectedReport === "atraso" ||
                  selectedReport === "clientes-loteamento" ||
                  selectedReport === "resultado-loteamento" ||
                  selectedReport === "contas-pagar" ||
                  selectedReport === "despesas-categoria" ||
                  selectedReport === "dre-mensal") && (
                  <LoteamentoCombobox
                    loteamentos={loteamentosData}
                    value={loteamentoIdInput}
                    onValueChange={setLoteamentoIdInput}
                    allOptionLabel="Todos os loteamentos"
                    className="w-full sm:w-[220px]"
                  />
                )}
                {selectedReport === "juros" && (
                  <Select value={contaIdJurosInput} onValueChange={setContaIdJurosInput}>
                    <SelectTrigger className="w-full sm:w-[260px]">
                      <SelectValue placeholder="Selecione uma conta" />
                    </SelectTrigger>
                    <SelectContent>
                      {contasData.map((conta) => (
                        <SelectItem key={conta.id_conta} value={String(conta.id_conta)}>
                          {conta.titular} ({conta.conta})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {selectedReport !== "juros" && selectedReport !== "clientes-loteamento" && selectedReport !== "aging" &&
                  /* Dividas por lote olha a posicao de hoje; periodo nao se aplica e
                     um filtro que nao faz nada so confunde. */
                  selectedReport !== "dividas-lote" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      className="w-full sm:w-[120px]"
                      value={dataIniInput}
                      onChange={(e) => setDataIniInput(e.target.value)}
                      placeholder="Data inicial"
                    />
                    <span className="text-xs text-muted-foreground">até</span>
                    <Input
                      className="w-full sm:w-[120px]"
                      value={dataFimInput}
                      onChange={(e) => setDataFimInput(e.target.value)}
                      placeholder="Data final"
                    />
                  </div>
                )}
                {selectedReport === "juros" && (
                  <Input
                    className="w-full sm:w-[90px]"
                    value={anoJurosInput}
                    onChange={(e) => setAnoJurosInput(e.target.value)}
                    placeholder="Ano"
                  />
                )}
                {selectedReport === "atraso" && (
                  <>
                    <Input
                      className="w-full sm:w-[90px]"
                      type="number"
                      min={0}
                      value={diasAtrasoInput}
                      onChange={(e) => setDiasAtrasoInput(e.target.value)}
                      placeholder="Dias atraso"
                    />
                    <Input
                      className="w-full sm:w-[200px]"
                      value={clienteInput}
                      onChange={(e) => setClienteInput(e.target.value)}
                      placeholder="Cliente"
                    />
                  </>
                )}
                {selectedReport === "dividas-lote" && (
                  <>
                    <LoteamentoMultiCombobox
                      loteamentos={loteamentosData}
                      isLoading={carregandoLoteamentos}
                      value={loteamentosSelecionadosInput}
                      onValueChange={(ids) => {
                        setLoteamentosSelecionadosInput(ids);
                        // Lotes marcados que nao pertencem mais aos loteamentos
                        // escolhidos sairiam do resultado sem explicacao.
                        setLotesSelecionadosInput((atuais) =>
                          ids.length === 0
                            ? atuais
                            : atuais.filter((idLote) => {
                                const lote = lotesDisponiveis.find((l) => l.id_lote === idLote);
                                return lote?.id_loteamento != null && ids.includes(lote.id_loteamento);
                              }),
                        );
                      }}
                      className="w-full sm:w-[220px]"
                    />
                    <LoteMultiCombobox
                      lotes={lotesFiltradosPorLoteamento}
                      isLoading={carregandoLotes}
                      value={lotesSelecionadosInput}
                      onValueChange={setLotesSelecionadosInput}
                      className="w-full sm:w-[220px]"
                    />
                    <Button
                      type="button"
                      variant={soAtrasadasLoteInput ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSoAtrasadasLoteInput((v) => !v)}
                    >
                      Somente atrasadas
                    </Button>
                  </>
                )}
            {selectedReport === "posicao-cliente" && (
                  <>
                    <Input
                      className="w-full sm:w-[200px]"
                      value={clienteInput}
                      onChange={(e) => setClienteInput(e.target.value)}
                      placeholder="Cliente ou CPF"
                    />
                    <Select
                      value={situacaoPosicaoInput}
                      onValueChange={(v) =>
                        setSituacaoPosicaoInput(v as "todos" | "quitados" | "em_aberto")
                      }
                    >
                      <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="todos">Todos</SelectItem>
                        <SelectItem value="em_aberto">Com saldo devedor</SelectItem>
                        <SelectItem value="quitados">Somente quitados</SelectItem>
                      </SelectContent>
                    </Select>
                  </>
                )}
                {selectedReport === "contas-pagar" && (
                  <Select
                    value={apenasAtrasoInput ? "atraso" : "todas"}
                    onValueChange={(v) => setApenasAtrasoInput(v === "atraso")}
                  >
                    <SelectTrigger className="w-full sm:w-[180px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas em aberto</SelectItem>
                      <SelectItem value="atraso">Somente atrasadas</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                {selectedReport !== "aging" && <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => {
                    setLoteamentoId(loteamentoIdInput);
                    setDataIni(dataIniInput);
                    setDataFim(dataFimInput);
                    setDiasAtraso(diasAtrasoInput);
                    setCliente(clienteInput);
                    if (selectedReport === "entradas") {
                      setHasSearchedEntradas(true);
                      setPageEntradas(1);
                    }
                    if (selectedReport === "atraso") {
                      setHasSearchedAtraso(true);
                      setPageAtraso(1);
                    }
                    if (selectedReport === "enderecos") {
                      setHasSearchedEnderecos(true);
                      setPageEnderecos(1);
                    }
                    if (selectedReport === "total-conta") {
                      setHasSearchedTotalConta(true);
                      setPageTotalConta(1);
                    }
                    if (selectedReport === "juros") {
                      setContaIdJuros(contaIdJurosInput);
                      setAnoJuros(anoJurosInput);
                      setHasSearchedJuros(true);
                    }
                    if (selectedReport === "clientes-loteamento") {
                      setHasSearchedClientesLoteamento(true);
                    }
                    setApenasAtraso(apenasAtrasoInput);
                    if (selectedReport === "resultado-loteamento") {
                      setHasSearchedResultadoLoteamento(true);
                    }
                    if (selectedReport === "contas-pagar") {
                      setHasSearchedContasPagar(true);
                      setPageContasPagar(1);
                    }
                    if (selectedReport === "fluxo-caixa") {
                      setHasSearchedFluxoCaixa(true);
                    }
                    if (selectedReport === "despesas-categoria") {
                      setHasSearchedDespesasCategoria(true);
                    }
                    if (selectedReport === "dre-mensal") {
                      setHasSearchedDreMensal(true);
                    }
                    if (selectedReport === "dividas-lote") {
                      setLoteamentosSelecionados(loteamentosSelecionadosInput);
                      setLotesSelecionados(lotesSelecionadosInput);
                      setSoAtrasadasLote(soAtrasadasLoteInput);
                      setHasSearchedDividasLote(true);
                    }
                    if (selectedReport === "posicao-cliente") {
                      setSituacaoPosicao(situacaoPosicaoInput);
                      setHasSearchedPosicaoCliente(true);
                      setPagePosicaoCliente(1);
                    }
                  }}
                >
                  Buscar
                </Button>}
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  disabled={
                    !canExportCsv || !(
                      selectedReport === "entradas" && entradasData.length > 0 ||
                      selectedReport === "atraso" && atrasadosData.length > 0 ||
                      selectedReport === "enderecos" && enderecosCarneData.length > 0 ||
                      selectedReport === "total-conta" && totalContaData.length > 0 ||
                      selectedReport === "juros" && jurosData && jurosData.meses.length > 0 ||
                      selectedReport === "clientes-loteamento" && clientesLoteamentoData.length > 0 ||
                      selectedReport === "resultado-loteamento" && resultadoLoteamentoData.length > 0 ||
                      selectedReport === "contas-pagar" && contasPagarData.length > 0 ||
                      selectedReport === "fluxo-caixa" && fluxoCaixaData.length > 0 ||
                      selectedReport === "despesas-categoria" && despesasCategoriaData.length > 0 ||
                      selectedReport === "dre-mensal" && dreMensalData.length > 0 ||
                      selectedReport === "posicao-cliente" && posicaoClienteItens.length > 0 ||
                      selectedReport === "dividas-lote" && dividasLoteData.itens.length > 0
                    )
                  }
                  onClick={() => {
                    const rows: object[] = [];
                    let filename = "relatorio.csv";

                    if (selectedReport === "entradas") {
                      filename = "entradas-por-loteamento.csv";
                      rows.push(
                        ...entradasData.map((r) => ({
                          loteamento: r.loteamento,
                          jan: r.jan,
                          fev: r.fev,
                          mar: r.mar,
                          abr: r.abr,
                          mai: r.mai,
                          jun: r.jun,
                          jul: r.jul,
                          ago: r.ago,
                          set: r.set,
                          out: r.out,
                          nov: r.nov,
                          dez: r.dez,
                          total: r.total,
                        })),
                      );
                    } else if (selectedReport === "dividas-lote") {
                      filename = "dividas-por-lote.csv";
                      rows.push(
                        ...dividasLoteData.itens.map((r) => ({
                          loteamento: r.loteamento,
                          lote: r.loteLabel,
                          cliente: r.cliente,
                          parcelasEmAberto: r.parcelas,
                          parcelasAtrasadas: r.parcelasAtrasadas,
                          valorOriginal: r.valorOriginal,
                          multa: r.multa,
                          juros: r.juros,
                          valorCorrigido: r.valorCorrigido,
                        })),
                      );
                    } else if (selectedReport === "posicao-cliente") {
                      filename = "posicao-por-cliente.csv";
                      rows.push(
                        ...posicaoClienteItens.map((r) => ({
                          cliente: r.cliente,
                          cpf: r.cpf ?? "",
                          loteamento: r.loteamento,
                          lote: r.lote,
                          dataVenda: r.dataVenda,
                          parcelas: r.qtdParcelas,
                          parcelasPagas: r.qtdPagas,
                          totalContratado: r.totalContratado,
                          totalPago: r.totalPago,
                          saldoDevedor: r.saldoDevedor,
                          totalAtrasado: r.totalAtrasado,
                          totalAVencer: r.totalAVencer,
                          percentualPago: Number(r.percentualPago.toFixed(2)),
                          situacao: r.quitado ? "Quitado" : "Em aberto",
                        })),
                      );
                    } else if (selectedReport === "atraso") {
                      filename = "titulos-em-atraso.csv";
                      rows.push(
                        ...atrasadosData.map((r) => ({
                          cliente: r.cliente,
                          lote: r.lote,
                          parcela: r.parcela,
                          vencimento: r.vencimento,
                          diasAtraso: r.diasAtraso,
                          valor: r.valor,
                          multa: r.multa,
                          juros: r.juros,
                          total: r.total,
                        })),
                      );
                    } else if (selectedReport === "enderecos") {
                      filename = "enderecos-para-carne.csv";
                      rows.push(
                        ...enderecosCarneData.map((r) => ({
                          loteamento: r.loteamento,
                          quadra: r.quadra,
                          lote: r.lote,
                          cliente: r.nome,
                          telefone: r.telefone,
                          endereco: r.endereco,
                          bairro: r.bairro,
                          cidade: r.cidade,
                          estado: r.estado,
                          cep: r.cep,
                          complemento: r.complemento,
                        })),
                      );
                    } else if (selectedReport === "total-conta") {
                      filename = "total-por-conta.csv";
                      rows.push(
                        ...totalContaData.map((r) => ({
                          apelido: r.apelido,
                          titular: r.titular,
                          agencia: r.agencia,
                          conta: r.conta,
                          qtdPagamentos: r.qtdPagamentos,
                          total: r.total,
                        })),
                      );
                    } else if (selectedReport === "juros" && jurosData) {
                      filename = "juros-recebidos.csv";
                      rows.push(
                        ...jurosData.meses.map((m) => ({
                          mes: m.mes,
                          total: m.total,
                        })),
                      );
                    } else if (selectedReport === "clientes-loteamento") {
                      filename = "clientes-por-loteamento.csv";
                      rows.push(
                        ...clientesLoteamentoData.map((r) => ({
                          loteamento: r.loteamento,
                          cliente: r.cliente,
                          quadra: r.quadra,
                          lote: r.lote,
                        })),
                      );
                    } else if (selectedReport === "resultado-loteamento") {
                      filename = "resultado-por-loteamento.csv";
                      rows.push(
                        ...resultadoLoteamentoData.map((r) => ({
                          loteamento: r.loteamento,
                          receita: r.receita,
                          despesas: r.despesas,
                          resultado: r.resultado,
                        })),
                      );
                    } else if (selectedReport === "contas-pagar") {
                      filename = "contas-a-pagar.csv";
                      rows.push(
                        ...contasPagarData.map((r) => ({
                          descricao: r.descricao,
                          loteamento: r.loteamento,
                          categoria: r.categoria,
                          fornecedor: r.fornecedor,
                          parcela: r.parcela,
                          vencimento: r.vencimento,
                          diasAtraso: r.diasAtraso,
                          valor: r.valor,
                        })),
                      );
                    } else if (selectedReport === "fluxo-caixa") {
                      filename = "fluxo-de-caixa.csv";
                      rows.push(
                        ...fluxoCaixaData.map((r) => ({
                          mes: r.mes,
                          entradas: r.entradas,
                          saidas: r.saidas,
                          saldo: r.saldo,
                        })),
                      );
                    } else if (selectedReport === "despesas-categoria") {
                      filename = "despesas-por-categoria.csv";
                      rows.push(
                        ...despesasCategoriaData.map((r) => ({
                          categoria: r.categoria,
                          grupo: r.grupo,
                          qtdDespesas: r.qtdDespesas,
                          valorTotal: r.valorTotal,
                          valorPago: r.valorPago,
                        })),
                      );
                    } else if (selectedReport === "dre-mensal") {
                      filename = "dre-mensal.csv";
                      rows.push(
                        ...dreMensalData.map((r) => {
                          const linha: Record<string, unknown> = { mes: r.mes };
                          for (const g of dreReceitaGrupos) linha[`receita_${g}`] = r.receitaPorGrupo[g] ?? 0;
                          linha.receita = r.receita;
                          for (const g of dreGrupos) linha[g] = r.despesasPorGrupo[g] ?? 0;
                          linha.despesasTotal = r.despesasTotal;
                          linha.resultado = r.resultado;
                          return linha;
                        }),
                      );
                    }

                    if (rows.length === 0) return;

                    const headers = Object.keys(rows[0] as object);
                    const csvLines = [
                      headers.join(";"),
                      ...rows.map((row) =>
                        headers
                          .map((key) => {
                            const value = (row as Record<string, unknown>)[key];
                            if (value == null) return "";
                            const text = String(value).replace(/"/g, '""');
                            return `"${text}"`;
                          })
                          .join(";"),
                      ),
                    ];

                    const blob = new Blob([csvLines.join("\n")], {
                      type: "text/csv;charset=utf-8;",
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = filename;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  <Download className="h-4 w-4" />
                  Exportar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={handlePrint}
                  disabled={!canPrint || !canExportPdf}
                >
                  <Printer className="h-4 w-4" />
                  Imprimir
                </Button>
              </div>
            </div>

            <div ref={printRef} className="space-y-4">
              {selectedReport === "aging" && <AgingReport />}
              {selectedReport === "entradas" && (
                <div className="glass-card rounded-lg overflow-hidden">
                  <div className="p-5 border-b border-border">
                    <h2 className="font-semibold">Entradas por Loteamento – {ano}</h2>
                  </div>
                  {loadingEntradas ? (
                    <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border bg-muted/50">
                            <th className="text-left px-5 py-3 font-medium text-muted-foreground">Loteamento</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Jan</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Fev</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Mar</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Abr</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Mai</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Jun</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Jul</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Ago</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Set</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Out</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Nov</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Dez</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground font-bold">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {entradasPage.map((row) => (
                            <tr key={row.loteamento} className="hover:bg-muted/30 transition-colors">
                              <td className="px-5 py-3 font-medium">{row.loteamento}</td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.jan)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.fev)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.mar)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.abr)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.mai)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.jun)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.jul)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.ago)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.set)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.out)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.nov)}
                              </td>
                              <td className="px-5 py-3 text-right text-muted-foreground">
                                {formatCurrency(row.dez)}
                              </td>
                              <td className="px-5 py-3 text-right font-bold">{formatCurrency(row.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t-2 border-border bg-muted/30">
                            <td className="px-5 py-3 font-bold">Total Geral</td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.jan, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.fev, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.mar, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.abr, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.mai, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.jun, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.jul, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.ago, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.set, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.out, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.nov, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.dez, 0))}
                            </td>
                            <td className="px-5 py-3 text-right font-bold text-primary">
                              {formatCurrency(entradasData.reduce((s, r) => s + r.total, 0))}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                  {entradasData.length > 0 && (
                    <div className="flex items-center justify-between px-5 py-3 border-t border-border text-xs text-muted-foreground">
                      <span>
                        Página {currentPageEntradas} de {totalPagesEntradas}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPageEntradas <= 1}
                          onClick={() => setPageEntradas(currentPageEntradas - 1)}
                        >
                          Anterior
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPageEntradas >= totalPagesEntradas}
                          onClick={() => setPageEntradas(currentPageEntradas + 1)}
                        >
                          Próxima
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

            {selectedReport === "dividas-lote" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">Dívidas por Lote</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Parcelas em aberto agrupadas por lote. O valor corrigido aplica os encargos
                    configurados: multa de {dividasLoteData.config.multa_percentual}% e juros de{" "}
                    {dividasLoteData.config.juros_tipo === "valor"
                      ? `${formatCurrency(dividasLoteData.config.juros_valor_dia)} ao dia`
                      : `${dividasLoteData.config.juros_percentual_dia}% ao dia`}
                    {dividasLoteData.config.carencia_dias > 0
                      ? `, após ${dividasLoteData.config.carencia_dias} dia(s) de carência`
                      : ""}
                    .
                  </p>
                </div>

                {!loadingDividasLote && dividasLoteData.itens.length > 0 && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border border-b border-border">
                    <div className="bg-card p-4">
                      <div className="text-xs text-muted-foreground">Lotes</div>
                      <div className="text-lg font-bold mt-0.5">{dividasLoteData.totais.qtdLotes}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {dividasLoteData.totais.parcelas} parcela(s) em aberto
                      </div>
                    </div>
                    <div className="bg-card p-4">
                      <div className="text-xs text-muted-foreground">Dívida (valor original)</div>
                      <div className="text-lg font-bold mt-0.5">
                        {formatCurrency(dividasLoteData.totais.valorOriginal)}
                      </div>
                    </div>
                    <div className="bg-card p-4">
                      <div className="text-xs text-muted-foreground">Encargos</div>
                      <div className="text-lg font-bold mt-0.5 text-destructive">
                        {formatCurrency(dividasLoteData.totais.encargos)}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        multa {formatCurrency(dividasLoteData.totais.multa)} · juros{" "}
                        {formatCurrency(dividasLoteData.totais.juros)}
                      </div>
                    </div>
                    <div className="bg-card p-4">
                      <div className="text-xs text-muted-foreground">Dívida corrigida</div>
                      <div className="text-lg font-bold mt-0.5 text-warning">
                        {formatCurrency(dividasLoteData.totais.valorCorrigido)}
                      </div>
                    </div>
                  </div>
                )}

                {loadingDividasLote ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : dividasLoteData.itens.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhum lote com dívida em aberto para o filtro escolhido.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Loteamento</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Lote</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Cliente</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Parcelas</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Valor original</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Encargos</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Valor corrigido</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {dividasLoteData.itens.map((row) => (
                          <tr key={row.id_lote} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3 text-muted-foreground">{row.loteamento}</td>
                            <td className="px-5 py-3 font-medium">{row.loteLabel}</td>
                            <td className="px-5 py-3">{row.cliente}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">
                              {row.parcelasAtrasadas > 0 ? (
                                <span className="text-destructive font-medium">
                                  {row.parcelasAtrasadas}
                                </span>
                              ) : (
                                0
                              )}
                              /{row.parcelas}
                            </td>
                            <td className="px-5 py-3 text-right">{formatCurrency(row.valorOriginal)}</td>
                            <td className="px-5 py-3 text-right text-destructive">
                              {formatCurrency(row.encargos)}
                            </td>
                            <td className="px-5 py-3 text-right font-bold text-warning">
                              {formatCurrency(row.valorCorrigido)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-border bg-muted/50 font-bold">
                          <td className="px-5 py-3" colSpan={4}>Total geral</td>
                          <td className="px-5 py-3 text-right">
                            {formatCurrency(dividasLoteData.totais.valorOriginal)}
                          </td>
                          <td className="px-5 py-3 text-right text-destructive">
                            {formatCurrency(dividasLoteData.totais.encargos)}
                          </td>
                          <td className="px-5 py-3 text-right text-warning">
                            {formatCurrency(dividasLoteData.totais.valorCorrigido)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )}

            {selectedReport === "posicao-cliente" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">Posição por Cliente</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Vendas com data no período — quem pagou e quem não pagou. O período filtra pela data
                    da venda, não pelo vencimento das parcelas.
                  </p>
                </div>

                {!loadingPosicaoCliente && posicaoClienteItens.length > 0 && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border border-b border-border">
                    <div className="bg-card p-4">
                      <div className="text-xs text-muted-foreground">Total contratado</div>
                      <div className="text-lg font-bold mt-0.5">
                        {formatCurrency(posicaoClienteData.totais.totalContratado)}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {posicaoClienteData.totais.qtdVendas} venda(s) ·{" "}
                        {posicaoClienteData.totais.qtdClientes} cliente(s)
                      </div>
                    </div>
                    <div className="bg-card p-4">
                      <div className="text-xs text-muted-foreground">Total pago</div>
                      <div className="text-lg font-bold mt-0.5 text-emerald-600">
                        {formatCurrency(posicaoClienteData.totais.totalPago)}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {posicaoClienteData.totais.percentualPago.toFixed(1)}% do contratado
                      </div>
                    </div>
                    <div className="bg-card p-4">
                      <div className="text-xs text-muted-foreground">Saldo devedor</div>
                      <div className="text-lg font-bold mt-0.5 text-warning">
                        {formatCurrency(posicaoClienteData.totais.saldoDevedor)}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {posicaoClienteData.totais.qtdQuitadas} venda(s) quitada(s)
                      </div>
                    </div>
                    <div className="bg-card p-4">
                      <div className="text-xs text-muted-foreground">Em atraso</div>
                      <div className="text-lg font-bold mt-0.5 text-destructive">
                        {formatCurrency(posicaoClienteData.totais.totalAtrasado)}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        A vencer: {formatCurrency(posicaoClienteData.totais.totalAVencer)}
                      </div>
                    </div>
                  </div>
                )}

                {loadingPosicaoCliente ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : posicaoClienteItens.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhuma venda encontrada no período.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Cliente</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Loteamento</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Lote</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Parcelas</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Total</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Pago</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Saldo</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Situação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {posicaoClientePage.map((row) => (
                          <tr key={row.id_venda} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3 font-medium">{row.cliente}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.loteamento}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.lote}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">
                              {row.qtdPagas}/{row.qtdParcelas}
                            </td>
                            <td className="px-5 py-3 text-right">{formatCurrency(row.totalContratado)}</td>
                            <td className="px-5 py-3 text-right text-emerald-600 font-medium">
                              {formatCurrency(row.totalPago)}
                            </td>
                            <td
                              className={`px-5 py-3 text-right font-bold ${
                                row.saldoDevedor > 0 ? "text-warning" : "text-muted-foreground"
                              }`}
                            >
                              {formatCurrency(row.saldoDevedor)}
                            </td>
                            <td className="px-5 py-3 text-right">
                              {row.quitado ? (
                                <span className="text-xs font-medium text-emerald-600">Quitado</span>
                              ) : row.totalAtrasado > 0 ? (
                                <span className="text-xs font-medium text-destructive">Em atraso</span>
                              ) : (
                                <span className="text-xs font-medium text-muted-foreground">Em dia</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-border bg-muted/50 font-bold">
                          <td className="px-5 py-3" colSpan={4}>
                            Total geral
                          </td>
                          <td className="px-5 py-3 text-right">
                            {formatCurrency(posicaoClienteData.totais.totalContratado)}
                          </td>
                          <td className="px-5 py-3 text-right text-emerald-600">
                            {formatCurrency(posicaoClienteData.totais.totalPago)}
                          </td>
                          <td className="px-5 py-3 text-right text-warning">
                            {formatCurrency(posicaoClienteData.totais.saldoDevedor)}
                          </td>
                          <td className="px-5 py-3" />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}

                {posicaoClienteItens.length > 0 && (
                  <div className="flex items-center justify-between px-5 py-3 border-t border-border text-xs text-muted-foreground">
                    <span>
                      Página {currentPagePosicaoCliente} de {totalPagesPosicaoCliente}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPagePosicaoCliente <= 1}
                        onClick={() => setPagePosicaoCliente(currentPagePosicaoCliente - 1)}
                      >
                        Anterior
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPagePosicaoCliente >= totalPagesPosicaoCliente}
                        onClick={() => setPagePosicaoCliente(currentPagePosicaoCliente + 1)}
                      >
                        Próxima
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedReport === "atraso" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">Títulos em Atraso</h2>
                  <p className="text-xs text-muted-foreground mt-1">Multa: 2% + Juros: 0,20% ao dia</p>
                </div>
                {loadingAtrasados ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Cliente</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Lote</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Parcela</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Vencimento</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Valor</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Dias</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Multa</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Juros</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {atrasoPage.map((row) => (
                          <tr key={row.id_pagamento} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3 font-medium">{row.cliente}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.lote}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.parcela}</td>
                            <td className="px-5 py-3 text-muted-foreground">{formatDateBR(row.vencimento, row.vencimento)}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{formatCurrency(row.valor)}</td>
                            <td className="px-5 py-3 text-right text-destructive font-medium">{row.diasAtraso}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{formatCurrency(row.multa)}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{formatCurrency(row.juros)}</td>
                            <td className="px-5 py-3 text-right font-bold text-warning">{formatCurrency(row.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {atrasadosData.length > 0 && (
                  <div className="flex items-center justify-between px-5 py-3 border-t border-border text-xs text-muted-foreground">
                    <span>
                      Página {currentPageAtraso} de {totalPagesAtraso}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPageAtraso <= 1}
                        onClick={() => setPageAtraso(currentPageAtraso - 1)}
                      >
                        Anterior
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPageAtraso >= totalPagesAtraso}
                        onClick={() => setPageAtraso(currentPageAtraso + 1)}
                      >
                        Próxima
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedReport === "total-conta" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">Total de Entradas por Conta</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Totais recebidos por conta bancária no período selecionado
                  </p>
                </div>
                {loadingTotalConta ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : totalContaData.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhum registro encontrado para os filtros selecionados
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border bg-muted/50">
                            <th className="text-left px-5 py-3 font-medium text-muted-foreground">Conta</th>
                            <th className="text-left px-5 py-3 font-medium text-muted-foreground">Apelido</th>
                            <th className="text-left px-5 py-3 font-medium text-muted-foreground">Agência</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Pagamentos</th>
                            <th className="text-right px-5 py-3 font-medium text-muted-foreground">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {totalContaPage.map((row) => (
                            <tr key={row.id_conta} className="hover:bg-muted/30 transition-colors">
                              <td className="px-5 py-3 font-medium">
                                {row.titular} ({row.conta})
                              </td>
                              <td className="px-5 py-3 text-muted-foreground">{row.apelido}</td>
                              <td className="px-5 py-3 text-muted-foreground">{row.agencia}</td>
                              <td className="px-5 py-3 text-right text-muted-foreground">{row.qtdPagamentos}</td>
                              <td className="px-5 py-3 text-right font-bold">{formatCurrency(row.total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex items-center justify-between px-5 py-3 border-t border-border text-xs text-muted-foreground">
                      <span>
                        Página {currentPageTotalConta} de {totalPagesTotalConta}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPageTotalConta <= 1}
                          onClick={() => setPageTotalConta(currentPageTotalConta - 1)}
                        >
                          Anterior
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentPageTotalConta >= totalPagesTotalConta}
                          onClick={() => setPageTotalConta(currentPageTotalConta + 1)}
                        >
                          Próxima
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {selectedReport === "juros" && jurosData && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold text-center">Relatório de Juros Recebidos (Pag. Atrasados)</h2>
                  <p className="text-xs text-muted-foreground mt-1 text-center">
                    {jurosData.titular && jurosData.conta
                      ? `Titular: ${jurosData.titular} – Agência: ${jurosData.agencia} Conta: ${jurosData.conta}`
                      : "Nenhuma informação de conta disponível"}
                  </p>
                </div>
                {loadingJuros ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : jurosData.meses.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhum registro encontrado para os filtros selecionados
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Mês</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {jurosData.meses
                          .slice()
                          .sort((a, b) => a.mes - b.mes)
                          .map((mes) => (
                            <tr key={mes.mes} className="hover:bg-muted/30 transition-colors">
                              <td className="px-5 py-3 text-muted-foreground">
                                {monthNames[mes.mes]} de {anoJuros}
                              </td>
                              <td className="px-5 py-3 text-right font-medium">
                                {formatCurrency(mes.total)}
                              </td>
                            </tr>
                          ))}
                        <tr className="border-t-2 border-border bg-muted/30">
                          <td className="px-5 py-3 font-bold">Total</td>
                          <td className="px-5 py-3 text-right font-bold text-primary">
                            {formatCurrency(jurosData.totalGeral)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {selectedReport === "enderecos" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold text-center">
                    Relação de clientes por loteamento – Entrega de carnês
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    {loteamentoId !== "all"
                      ? `Loteamento: ${
                          loteamentosData.find((l) => String(l.id_loteamento) === loteamentoId)?.nome ??
                          "selecionado"
                        }`
                      : "Todos os loteamentos com clientes com venda"}
                  </p>
                </div>
                {loadingEnderecosCarne ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Cliente</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Telefone</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Endereço</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Bairro</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Cidade/UF</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">CEP</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Lote/Quadra</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Assinatura</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {enderecosPage.map((row) => (
                          <tr
                            key={`${row.id_cliente}-${row.lote}-${row.quadra}`}
                            className="hover:bg-muted/30 transition-colors"
                          >
                            <td className="px-5 py-3 font-medium">{row.nome}</td>
                            <td className="px-5 py-3 text-muted-foreground">
                              {row.telefone || "-"}
                            </td>
                            <td className="px-5 py-3 text-muted-foreground">
                              {row.endereco}
                              {row.complemento ? `, ${row.complemento}` : ""}
                            </td>
                            <td className="px-5 py-3 text-muted-foreground">{row.bairro}</td>
                            <td className="px-5 py-3 text-muted-foreground">
                              {row.cidade}
                              {row.estado ? `/${row.estado}` : ""}
                            </td>
                            <td className="px-5 py-3 text-muted-foreground">{row.cep}</td>
                            <td className="px-5 py-3 text-muted-foreground">
                              Lote: {row.lote || "-"} Quadra: {row.quadra || "-"}
                            </td>
                            <td className="px-5 py-3 text-muted-foreground assinatura-cell">
                              <div className="assinatura-linha" />
                            </td>
                          </tr>
                        ))}
                        {enderecosCarneData.length === 0 && (
                          <tr>
                            <td
                              colSpan={7}
                              className="px-5 py-6 text-center text-sm text-muted-foreground"
                            >
                              Nenhum cliente encontrado para os filtros selecionados
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
                {enderecosCarneData.length > 0 && (
                  <div className="flex items-center justify-between px-5 py-3 border-t border-border text-xs text-muted-foreground">
                    <span>
                      Página {currentPageEnderecos} de {totalPagesEnderecos}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPageEnderecos <= 1}
                        onClick={() => setPageEnderecos(currentPageEnderecos - 1)}
                      >
                        Anterior
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPageEnderecos >= totalPagesEnderecos}
                        onClick={() => setPageEnderecos(currentPageEnderecos + 1)}
                      >
                        Próxima
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedReport === "clientes-loteamento" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">
                    Clientes por Loteamento
                    {loteamentoId !== "all" && (
                      <span className="font-normal text-sm text-muted-foreground"> – Loteamento selecionado</span>
                    )}
                  </h2>
                </div>
                {loadingClientesLoteamento ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : clientesLoteamentoData.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhum cliente encontrado para os filtros selecionados.
                  </div>
                ) : (
                  <div className="space-y-6 p-5">
                    {Object.entries(
                      clientesLoteamentoData.reduce<Record<string, ClientePorLoteamento[]>>((acc, row) => {
                        const key = row.loteamento || "Sem loteamento";
                        if (!acc[key]) acc[key] = [];
                        acc[key].push(row);
                        return acc;
                      }, {}),
                    ).map(([loteamento, rows]) => (
                      <div key={loteamento} className="border border-border rounded-md overflow-hidden">
                        <div className="px-4 py-2 bg-muted/60 border-b border-border">
                          <h3 className="font-semibold text-sm">
                            Loteamento: {loteamento}
                          </h3>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-border bg-muted/40">
                                <th className="text-left px-4 py-2.5 font-medium text-xs text-muted-foreground">
                                  Cliente
                                </th>
                                <th className="text-left px-4 py-2.5 font-medium text-xs text-muted-foreground">
                                  Quadra
                                </th>
                                <th className="text-left px-4 py-2.5 font-medium text-xs text-muted-foreground">
                                  Lote
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {rows.map((row) => (
                                <tr key={`${row.id_cliente}-${row.quadra}-${row.lote}`} className="hover:bg-muted/20">
                                  <td className="px-4 py-2.5">
                                    <span className="font-medium">{row.cliente}</span>
                                  </td>
                                  <td className="px-4 py-2.5 text-muted-foreground">
                                    {row.quadra || "—"}
                                  </td>
                                  <td className="px-4 py-2.5 text-muted-foreground">
                                    {row.lote || "—"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {selectedReport === "resultado-loteamento" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">Resultado por Loteamento</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Receita recebida menos despesas de obra pagas — margem de cada empreendimento
                  </p>
                </div>
                {loadingResultadoLoteamento ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : resultadoLoteamentoData.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhum loteamento encontrado para os filtros selecionados
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Loteamento</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Receita</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Despesas</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Resultado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {resultadoLoteamentoData.map((row) => (
                          <tr key={row.id_loteamento} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3 font-medium">{row.loteamento}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{formatCurrency(row.receita)}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{formatCurrency(row.despesas)}</td>
                            <td className={`px-5 py-3 text-right font-bold ${row.resultado >= 0 ? "text-primary" : "text-destructive"}`}>
                              {formatCurrency(row.resultado)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-border bg-muted/30">
                          <td className="px-5 py-3 font-bold">Total Geral</td>
                          <td className="px-5 py-3 text-right font-bold">
                            {formatCurrency(resultadoLoteamentoData.reduce((s, r) => s + r.receita, 0))}
                          </td>
                          <td className="px-5 py-3 text-right font-bold">
                            {formatCurrency(resultadoLoteamentoData.reduce((s, r) => s + r.despesas, 0))}
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-primary">
                            {formatCurrency(resultadoLoteamentoData.reduce((s, r) => s + r.resultado, 0))}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )}

            {selectedReport === "contas-pagar" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">Contas a Pagar</h2>
                  <p className="text-xs text-muted-foreground mt-1">Parcelas de despesas em aberto</p>
                </div>
                {loadingContasPagar ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : contasPagarData.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhuma conta a pagar encontrada para os filtros selecionados
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Descrição</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Loteamento</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Categoria</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Fornecedor</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Parcela</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Vencimento</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Valor</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Dias</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {contasPagarPage.map((row) => (
                          <tr key={row.id_despesa_parcela} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3 font-medium">{row.descricao}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.loteamento}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.categoria}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.fornecedor}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.parcela}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.vencimento}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{formatCurrency(row.valor)}</td>
                            <td className={`px-5 py-3 text-right font-medium ${row.diasAtraso > 0 ? "text-destructive" : "text-muted-foreground"}`}>
                              {row.diasAtraso > 0 ? row.diasAtraso : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {contasPagarData.length > 0 && (
                  <div className="flex items-center justify-between px-5 py-3 border-t border-border text-xs text-muted-foreground">
                    <span>
                      Página {currentPageContasPagar} de {totalPagesContasPagar}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPageContasPagar <= 1}
                        onClick={() => setPageContasPagar(currentPageContasPagar - 1)}
                      >
                        Anterior
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={currentPageContasPagar >= totalPagesContasPagar}
                        onClick={() => setPageContasPagar(currentPageContasPagar + 1)}
                      >
                        Próxima
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedReport === "fluxo-caixa" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">Fluxo de Caixa</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Entradas x saídas por mês (sem período informado, últimos 12 meses)
                  </p>
                </div>
                {loadingFluxoCaixa ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : fluxoCaixaData.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhum lançamento encontrado para o período selecionado
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Mês</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Entradas</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Saídas</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Saldo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {fluxoCaixaData.map((row) => (
                          <tr key={row.mes} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3 font-medium">{row.mes}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{formatCurrency(row.entradas)}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{formatCurrency(row.saidas)}</td>
                            <td className={`px-5 py-3 text-right font-bold ${row.saldo >= 0 ? "text-primary" : "text-destructive"}`}>
                              {formatCurrency(row.saldo)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-border bg-muted/30">
                          <td className="px-5 py-3 font-bold">Total</td>
                          <td className="px-5 py-3 text-right font-bold">
                            {formatCurrency(fluxoCaixaData.reduce((s, r) => s + r.entradas, 0))}
                          </td>
                          <td className="px-5 py-3 text-right font-bold">
                            {formatCurrency(fluxoCaixaData.reduce((s, r) => s + r.saidas, 0))}
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-primary">
                            {formatCurrency(fluxoCaixaData.reduce((s, r) => s + r.saldo, 0))}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )}

            {selectedReport === "despesas-categoria" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">Despesas por Categoria</h2>
                  <p className="text-xs text-muted-foreground mt-1">Valor lançado e valor já pago por categoria</p>
                </div>
                {loadingDespesasCategoria ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : despesasCategoriaData.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhuma despesa encontrada para os filtros selecionados
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Categoria</th>
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Grupo</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Despesas</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Valor Total</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Valor Pago</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {despesasCategoriaData.map((row) => (
                          <tr key={row.id_categoria} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3 font-medium">{row.categoria}</td>
                            <td className="px-5 py-3 text-muted-foreground">{row.grupo}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{row.qtdDespesas}</td>
                            <td className="px-5 py-3 text-right font-bold">{formatCurrency(row.valorTotal)}</td>
                            <td className="px-5 py-3 text-right text-muted-foreground">{formatCurrency(row.valorPago)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-border bg-muted/30">
                          <td className="px-5 py-3 font-bold" colSpan={2}>Total Geral</td>
                          <td className="px-5 py-3 text-right font-bold">
                            {despesasCategoriaData.reduce((s, r) => s + r.qtdDespesas, 0)}
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-primary">
                            {formatCurrency(despesasCategoriaData.reduce((s, r) => s + r.valorTotal, 0))}
                          </td>
                          <td className="px-5 py-3 text-right font-bold">
                            {formatCurrency(despesasCategoriaData.reduce((s, r) => s + r.valorPago, 0))}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )}

            {selectedReport === "dre-mensal" && (
              <div className="glass-card rounded-lg overflow-hidden">
                <div className="p-5 border-b border-border">
                  <h2 className="font-semibold">DRE Mensal</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    {loteamentoId !== "all"
                      ? `Loteamento: ${loteamentosData.find((l) => String(l.id_loteamento) === loteamentoId)?.nome ?? "selecionado"}`
                      : "Visão geral da empresa (inclui despesas administrativas)"}
                  </p>
                </div>
                {loadingDreMensal ? (
                  <div className="p-5 text-sm text-muted-foreground">Carregando dados...</div>
                ) : dreMensalData.length === 0 ? (
                  <div className="p-5 text-sm text-muted-foreground">
                    Nenhum lançamento encontrado para os filtros selecionados
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-5 py-3 font-medium text-muted-foreground">Mês</th>
                          {dreReceitaGrupos.map((g) => (
                            <th key={`r-${g}`} className="text-right px-5 py-3 font-medium text-muted-foreground">(+) {g}</th>
                          ))}
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Receita Total</th>
                          {dreGrupos.map((g) => (
                            <th key={g} className="text-right px-5 py-3 font-medium text-muted-foreground">(−) {g}</th>
                          ))}
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Despesas Total</th>
                          <th className="text-right px-5 py-3 font-medium text-muted-foreground">Resultado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {dreMensalData.map((row) => (
                          <tr key={row.mes} className="hover:bg-muted/30 transition-colors">
                            <td className="px-5 py-3 font-medium">{row.mes}</td>
                            {dreReceitaGrupos.map((g) => (
                              <td key={`r-${g}`} className="px-5 py-3 text-right text-muted-foreground">
                                {row.receitaPorGrupo[g] ? formatCurrency(row.receitaPorGrupo[g]) : "—"}
                              </td>
                            ))}
                            <td className="px-5 py-3 text-right font-medium">{formatCurrency(row.receita)}</td>
                            {dreGrupos.map((g) => (
                              <td key={g} className="px-5 py-3 text-right text-muted-foreground">
                                {row.despesasPorGrupo[g] ? formatCurrency(row.despesasPorGrupo[g]) : "—"}
                              </td>
                            ))}
                            <td className="px-5 py-3 text-right font-medium">{formatCurrency(row.despesasTotal)}</td>
                            <td className={`px-5 py-3 text-right font-bold ${row.resultado >= 0 ? "text-primary" : "text-destructive"}`}>
                              {formatCurrency(row.resultado)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-border bg-muted/30">
                          <td className="px-5 py-3 font-bold">Total</td>
                          {dreReceitaGrupos.map((g) => (
                            <td key={`r-${g}`} className="px-5 py-3 text-right font-bold">
                              {formatCurrency(dreMensalData.reduce((s, r) => s + (r.receitaPorGrupo[g] ?? 0), 0))}
                            </td>
                          ))}
                          <td className="px-5 py-3 text-right font-bold">
                            {formatCurrency(dreMensalData.reduce((s, r) => s + r.receita, 0))}
                          </td>
                          {dreGrupos.map((g) => (
                            <td key={g} className="px-5 py-3 text-right font-bold">
                              {formatCurrency(dreMensalData.reduce((s, r) => s + (r.despesasPorGrupo[g] ?? 0), 0))}
                            </td>
                          ))}
                          <td className="px-5 py-3 text-right font-bold">
                            {formatCurrency(dreMensalData.reduce((s, r) => s + r.despesasTotal, 0))}
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-primary">
                            {formatCurrency(dreMensalData.reduce((s, r) => s + r.resultado, 0))}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Relatorios;
