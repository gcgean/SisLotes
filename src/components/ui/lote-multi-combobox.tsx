import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface LoteMultiOption {
  id_lote: number;
  quadra: string;
  lote: string;
  /** Nome do loteamento, exibido como contexto na lista. */
  loteamento?: string | null;
}

export function rotuloDoLote(l: { quadra: string; lote: string }) {
  return `Q.${l.quadra} - L.${l.lote}`;
}

interface Props {
  lotes: LoteMultiOption[];
  /** ids selecionados; vazio = todos */
  value: number[];
  onValueChange: (ids: number[]) => void;
  allLabel?: string;
  isLoading?: boolean;
  className?: string;
}

/**
 * Seleção de um ou vários lotes, com busca por quadra, lote ou loteamento.
 * Irmão do LoteamentoMultiCombobox e com o mesmo contrato: lista vazia = todos.
 *
 * A linha é um div, não <label> nem <button>, pelo mesmo motivo documentado lá:
 * com <label> o clique chega duas vezes e se anula, e um <button> aninharia o
 * button que o Checkbox renderiza.
 */
export function LoteMultiCombobox({
  lotes,
  value,
  onValueChange,
  allLabel = "Todos os lotes",
  isLoading = false,
  className,
}: Props) {
  const [busca, setBusca] = React.useState("");

  const termo = busca.trim().toLowerCase();
  const opcoes = termo
    ? lotes.filter(
        (l) =>
          rotuloDoLote(l).toLowerCase().includes(termo) ||
          (l.loteamento ?? "").toLowerCase().includes(termo),
      )
    : lotes;

  function toggle(id: number) {
    onValueChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  }

  const rotulo =
    value.length === 0
      ? allLabel
      : value.length === 1
        ? (() => {
            const l = lotes.find((x) => x.id_lote === value[0]);
            return l ? rotuloDoLote(l) : "1 lote";
          })()
        : `${value.length} lotes`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className={cn("gap-2 justify-between font-normal", className)}>
          <span className="truncate">{rotulo}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-2" align="start">
        <Input
          placeholder="Buscar por quadra, lote ou loteamento..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="h-8 mb-2 text-sm"
        />
        <div className="max-h-[300px] overflow-y-auto space-y-1">
          {opcoes.length === 0 && (
            <div className="px-2 py-3 text-xs text-muted-foreground text-center">
              {isLoading ? "Carregando…" : "Nenhum lote encontrado."}
            </div>
          )}
          {opcoes.map((l) => {
            const marcado = value.includes(l.id_lote);
            return (
              <div
                key={l.id_lote}
                role="option"
                aria-selected={marcado}
                tabIndex={0}
                onClick={() => toggle(l.id_lote)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle(l.id_lote);
                  }
                }}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted focus:bg-muted focus:outline-none cursor-pointer text-sm text-left"
              >
                <Checkbox
                  checked={marcado}
                  className="pointer-events-none shrink-0"
                  tabIndex={-1}
                  aria-hidden="true"
                />
                <span className="truncate flex-1 min-w-0">
                  {rotuloDoLote(l)}
                  {l.loteamento && (
                    <span className="text-xs text-muted-foreground"> — {l.loteamento}</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
        {value.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-2 h-8 text-xs"
            onClick={() => onValueChange([])}
          >
            Limpar seleção
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
