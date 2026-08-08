"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CircleDollarSign, Globe, LoaderCircle, Plus, ReceiptText, Repeat2 } from "lucide-react";
import { addFinancialItem } from "@/app/actions";
import { CountryFlagAvatar, countrySuggestions } from "@/components/finance/country-flag-avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";

type FinancialType = "oneOff" | "recurring" | "income" | "reserve";

const typeOptions = [
  { value: "oneOff", label: "Gasto Pontual", description: "Alimentação, transporte, passagens", icon: ReceiptText },
  { value: "recurring", label: "Gasto Recorrente", description: "Aluguel da casa da missão, contas", icon: Repeat2 },
  { value: "income", label: "Doação / Entrada", description: "Recursos recebidos para a equipe", icon: CircleDollarSign },
  { value: "reserve", label: "Fundo no País", description: "Saldo mantido para a equipe", icon: Globe },
] as const;

const typeCopy: Record<FinancialType, { name: string; value: string; placeholder: string; submit: string }> = {
  oneOff: { name: "Descrição do gasto da missão", value: "Valor (R$)", placeholder: "Ex.: Almoço da equipe de missão", submit: "Salvar gasto da equipe" },
  recurring: { name: "Qual despesa se repete todo mês?", value: "Valor por mês (R$)", placeholder: "Ex.: Aluguel da residência da missão", submit: "Salvar despesa recorrente" },
  income: { name: "Origem da doação / recurso", value: "Valor recebido (R$)", placeholder: "Ex.: Oferta / Doação para a missão", submit: "Salvar doação recebida" },
  reserve: { name: "Nome do fundo / projeto", value: "Valor disponível (R$)", placeholder: "Ex.: Fundo Missão Granada 2026", submit: "Salvar fundo" },
};

const selectClassName = "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)] outline-none transition focus:border-primary/70 focus:ring-2 focus:ring-primary/15";

export function QuickAddDialog() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<FinancialType>("oneOff");
  const [institution, setInstitution] = useState("Granada");
  const [state, action, pending] = useActionState(addFinancialItem, {});
  const formRef = useRef<HTMLFormElement>(null);
  const lastStateRef = useRef(state);
  const { toast } = useToast();

  useEffect(() => {
    if (lastStateRef.current === state) return;
    lastStateRef.current = state;

    if (state.error) {
      toast({ title: "Lançamento não salvo", description: state.error, variant: "error" });
    }
    if (state.success) {
      toast({ title: "Lançamento da missão salvo", description: "Saldos e relatórios foram atualizados.", variant: "success" });
      formRef.current?.reset();
      window.setTimeout(() => {
        setOpen(false);
        setType("oneOff");
        setInstitution("Granada");
      }, 0);
    }
  }, [state, toast]);

  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const date = `${month}-${String(now.getDate()).padStart(2, "0")}`;
  const copy = typeCopy[type];
  const selectedType = typeOptions.find((option) => option.value === type)!;
  const SelectedTypeIcon = selectedType.icon;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5 cursor-pointer font-semibold">
          <Plus className="size-4" />
          <span className="hidden sm:inline">Registrar Lançamento</span>
          <span className="sm:hidden">Lançar</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Registrar Lançamento da Missão</DialogTitle>
          <DialogDescription>
            Registre doações recebidas ou despesas operacionais da equipe. O impacto é refletido nos relatórios em tempo real.
          </DialogDescription>
        </DialogHeader>

        <form ref={formRef} action={action} className="mt-4 space-y-5">
          <input type="hidden" name="type" value={type} />

          <fieldset className="space-y-2.5">
            <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tipo de Movimentação</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {typeOptions.map((option) => {
                const Icon = option.icon;
                const selected = option.value === type;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setType(option.value)}
                    aria-pressed={selected}
                    className={cn(
                      "flex min-h-20 flex-col items-start justify-between rounded-xl border p-3 text-left transition cursor-pointer hover:border-primary/35 hover:bg-accent",
                      selected ? "border-primary/55 bg-primary/10 text-foreground shadow-xs font-semibold" : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    <Icon className={cn("size-4", selected && "text-primary")} />
                    <span>
                      <span className="block text-xs font-semibold text-foreground">{option.label}</span>
                      <span className="mt-0.5 hidden text-[10px] leading-4 sm:block">{option.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <section className="rounded-2xl border border-border bg-secondary/25 p-4 sm:p-5">
            <div className="mb-4 flex items-center gap-2">
              <SelectedTypeIcon className="size-4 text-primary" />
              <h3 className="text-sm font-semibold">Dados da Movimentação</h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_190px]">
              <div className="space-y-2">
                <Label htmlFor="new-name">{copy.name}</Label>
                <Input id="new-name" name="name" required autoFocus placeholder={copy.placeholder} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-amount">{copy.value}</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">R$</span>
                  <Input id="new-amount" name="amount" required inputMode="decimal" placeholder="0,00" className="pl-10 tabular" />
                </div>
              </div>
            </div>
          </section>

          {type !== "reserve" && (
            <section className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {type !== "income" && (
                  <div className="space-y-2">
                    <Label htmlFor="new-category">Categoria do Gasto</Label>
                    <select id="new-category" name="category" defaultValue="Alimentação" className={selectClassName}>
                      <option>Alimentação</option>
                      <option>Transporte</option>
                      <option>Moradia</option>
                      <option>Saúde</option>
                      <option>Compras</option>
                      <option>Outros</option>
                    </select>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="new-member">Integrante Responsável <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                  <Input id="new-member" name="nome_integrante" placeholder="Ex.: Irmão João" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-month">Mês de Referência</Label>
                  <Input id="new-month" name="month" type="month" defaultValue={month} required />
                </div>
                {(type === "oneOff" || type === "income") && (
                  <div className="space-y-2">
                    <Label htmlFor="new-date">Data do Lançamento</Label>
                    <Input id="new-date" name="date" type="date" defaultValue={date} required />
                  </div>
                )}
              </div>
            </section>
          )}

          {type === "reserve" && (
            <section className="space-y-4">
              <div className="flex items-center gap-3">
                <CountryFlagAvatar country={institution} />
                <div>
                  <h3 className="text-sm font-medium">Dados do Saldo / País</h3>
                  <p className="text-xs text-muted-foreground">Define em qual país de missão o saldo fica alocado.</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="quick-institution">País de Atuação</Label>
                  <Input id="quick-institution" name="institution" list="quick-country-options" value={institution} onChange={(event) => setInstitution(event.target.value)} required placeholder="Ex.: Granada" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="quick-product">Nome da Equipe <span className="font-normal text-muted-foreground">(opcional)</span></Label>
                  <Input id="quick-product" name="product" placeholder="Ex.: Equipe Granada 2026" />
                </div>
              </div>
              <datalist id="quick-country-options">{countrySuggestions.map((country) => <option key={country} value={country} />)}</datalist>
            </section>
          )}

          {state.error && <p className="rounded-lg bg-destructive/10 p-3 text-xs text-negative">{state.error}</p>}

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">Você pode consultar este lançamento nos relatórios.</p>
            <Button type="submit" className="w-full sm:w-auto cursor-pointer" disabled={pending}>
              {pending && <LoaderCircle className="size-4 animate-spin" />}
              {pending ? "Salvando…" : copy.submit}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
