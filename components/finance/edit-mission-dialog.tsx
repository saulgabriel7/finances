"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { Calculator, Check, Pencil, Plane, Plus, Settings, Trash2, Users, Wallet } from "lucide-react";
import { updateEquipeMissao } from "@/app/actions";
import { CountrySelectPicker } from "@/components/finance/country-select-picker";
import { CurrencySelectPicker } from "@/components/currency/currency-select-picker";
import { supportedCurrencies, estimateInBrl } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import type { EquipeMissao, IntegranteEquipe } from "@/lib/types";

export function EditMissionDialog({
  equipe,
  integrantes,
}: {
  equipe: EquipeMissao | null;
  integrantes: IntegranteEquipe[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(updateEquipeMissao, {});
  const { toast } = useToast();

  const [teamName, setTeamName] = useState(equipe?.nome_equipe || "");
  const [countryDest, setCountryDest] = useState(equipe?.pais_destino || "");
  const [members, setMembers] = useState<Array<{ id: string | null; nome: string }>>(
    integrantes.length > 0
      ? integrantes.map((integrante) => ({ id: integrante.id, nome: integrante.nome }))
      : [{ id: null, nome: "Integrante 1" }],
  );

  const [dailyCostPerPerson, setDailyCostPerPerson] = useState(String(equipe?.diaria_por_pessoa ?? "0"));
  const [stayDays, setStayDays] = useState(String(equipe?.dias_estadia ?? "1"));
  const [budgetCurrency, setBudgetCurrency] = useState(equipe?.moeda_estadia || "BRL");

  const [arrivalDate, setArrivalDate] = useState(
    equipe?.data_chegada || new Date().toISOString().slice(0, 10),
  );

  const [returnTicketCostPerPersonBrl, setReturnTicketCostPerPersonBrl] = useState(
    String(equipe?.passagem_volta_por_pessoa ?? "0"),
  );
  const [returnTicketPaid, setReturnTicketPaid] = useState(equipe?.passagem_volta_paga || false);

  // Data limite de retorno calculada
  const computedReturnLimitDate = useMemo(() => {
    if (!arrivalDate) return "";
    const days = Math.max(1, Number(stayDays) || 1);
    const date = new Date(arrivalDate);
    if (Number.isNaN(date.getTime())) return "";
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  }, [arrivalDate, stayDays]);

  useEffect(() => {
    if (state.success) {
      toast({ title: "Sucesso!", description: state.success });
      const timer = setTimeout(() => setOpen(false), 0);
      return () => clearTimeout(timer);
    } else if (state.error) {
      toast({ title: "Erro ao atualizar", description: state.error, variant: "error" });
    }
  }, [state, toast]);

  const validMemberCount = Math.max(1, members.filter((member) => member.nome.trim().length > 0).length);

  // Subtotal Estadia por Pessoa
  const stayCostPerPersonLocal = (Number(dailyCostPerPerson) || 0) * (Number(stayDays) || 1);
  const stayCostPerPersonBrl = estimateInBrl(stayCostPerPersonLocal, budgetCurrency);

  // Subtotal Passagem por Pessoa
  const returnTicketPerPersonBrl = returnTicketPaid ? 0 : Number(returnTicketCostPerPersonBrl) || 0;

  // Meta por Integrante
  const goalPerMemberBrl = stayCostPerPersonBrl + returnTicketPerPersonBrl;
  const totalTeamBudgetBrl = goalPerMemberBrl * validMemberCount;

  function addMember() {
    setMembers((previous) => [...previous, { id: null, nome: "" }]);
  }

  function updateMember(index: number, val: string) {
    setMembers((previous) => {
      const copy = [...previous];
      copy[index] = { ...copy[index], nome: val };
      return copy;
    });
  }

  function removeMember(index: number) {
    setMembers((previous) => previous.filter((_, memberIndex) => memberIndex !== index));
  }

  const activeSymbol = supportedCurrencies.find((c) => c.code === budgetCurrency)?.symbol || "$";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 text-xs font-semibold">
          <Pencil className="size-3.5" /> Editar Dados da Missão
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="size-4 text-primary" /> Editar Configurações da Missão
          </DialogTitle>
          <DialogDescription>
            Altere os valores da estadia, diária, voo de volta e integrantes. As metas de arrecadação serão recalculadas automaticamente.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-5 pt-2">
          {/* BLOCO 1: NOME & PAÍS */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Nome da Equipe</Label>
              <Input value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Informe o nome da equipe" />
            </div>

            <div className="space-y-2">
              <Label>País de Atuação</Label>
              <CountrySelectPicker value={countryDest} onChange={(val) => setCountryDest(val)} />
            </div>
          </div>

          {/* BLOCO 2: DIÁRIA, DIAS & MOEDA */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <Wallet className="size-3.5" /> Orçamento da Estadia
              </h4>
              <div className="flex items-center gap-1.5">
                <Label className="text-xs text-muted-foreground">Moeda:</Label>
                <CurrencySelectPicker value={budgetCurrency} onChange={(code) => setBudgetCurrency(code)} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Diária por Pessoa ({budgetCurrency})</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{activeSymbol}</span>
                  <Input
                    className="pl-9 h-9 text-xs tabular"
                    type="number"
                    min="0"
                    step="0.01"
                    value={dailyCostPerPerson}
                    onChange={(e) => setDailyCostPerPerson(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Duração da Missão (Dias)</Label>
                <Input
                  className="h-9 text-xs"
                  type="number"
                  min="1"
                  step="1"
                  value={stayDays}
                  onChange={(e) => setStayDays(e.target.value)}
                />
              </div>
            </div>

            <div className="text-xs text-muted-foreground flex justify-between bg-accent/40 p-2.5 rounded-lg">
              <span>Subtotal Estadia por Pessoa ({stayDays} dias):</span>
              <span className="font-bold text-foreground">{budgetCurrency} {stayCostPerPersonLocal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} (≈ R$ {stayCostPerPersonBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })})</span>
            </div>
          </div>

          {/* BLOCO 3: PASSAGEM DE VOLTA */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                <Plane className="size-3.5" /> Passagem de Volta para o Brasil
              </h4>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={returnTicketPaid}
                  onChange={(e) => setReturnTicketPaid(e.target.checked)}
                  className="cursor-pointer rounded border-amber-500/50 text-amber-500"
                />
                Já está paga
              </label>
            </div>

            {!returnTicketPaid && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Chegada no País</Label>
                  <Input type="date" className="h-8 text-xs" value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px] text-amber-500">Retorno Calculado</Label>
                  <Input type="date" className="h-8 text-xs bg-muted" value={computedReturnLimitDate} readOnly />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Valor Volta / Pessoa (R$)</Label>
                  <Input type="number" min="0" step="0.01" className="h-8 text-xs" value={returnTicketCostPerPersonBrl} onChange={(e) => setReturnTicketCostPerPersonBrl(e.target.value)} />
                </div>
              </div>
            )}
          </div>

          {/* BLOCO 4: INTEGRANTES DA EQUIPE */}
          <div className="space-y-3 border-t border-border pt-3">
            <div className="flex items-center justify-between">
              <Label className="font-semibold flex items-center gap-1.5">
                <Users className="size-4 text-primary" /> Integrantes ({members.length})
              </Label>
              <Button type="button" variant="outline" size="sm" onClick={addMember} className="h-7 text-[11px] gap-1">
                <Plus className="size-3" /> Adicionar
              </Button>
            </div>

            <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
              {members.map((member, idx) => (
                <div key={member.id ?? `new-${idx}`} className="flex items-center gap-2">
                  <Input
                    className="h-8 text-xs"
                    placeholder={`Nome do integrante ${idx + 1}`}
                    value={member.nome}
                    onChange={(e) => updateMember(idx, e.target.value)}
                  />
                  {members.length > 1 && (
                    <button type="button" onClick={() => removeMember(idx)} className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-negative" aria-label={`Remover ${member.nome || `integrante ${idx + 1}`}`}>
                      <Trash2 className="size-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* RESUMO CALCULADO DA NOVA META */}
          <div className="rounded-xl border border-positive/30 bg-positive/5 p-3.5 text-xs space-y-1">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-positive uppercase tracking-wider flex items-center gap-1">
                <Calculator className="size-3.5" /> Nova Meta / Integrante:
              </span>
              <span className="text-base font-bold text-positive">
                R$ {goalPerMemberBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Orçamento Total da Equipe ({validMemberCount} integrantes): <strong>R$ {totalTeamBudgetBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong>
            </p>
          </div>

          {/* Hidden Form Fields */}
          <input type="hidden" name="nome_equipe" value={teamName} />
          <input type="hidden" name="pais_destino" value={countryDest} />
          <input type="hidden" name="integrantes" value={JSON.stringify(members.filter((member) => member.nome.trim().length > 0))} />
          <input type="hidden" name="diaria_por_pessoa" value={dailyCostPerPerson} />
          <input type="hidden" name="dias_estadia" value={stayDays} />
          <input type="hidden" name="moeda_estadia" value={budgetCurrency} />
          <input type="hidden" name="data_chegada" value={arrivalDate} />
          <input type="hidden" name="passagem_volta_por_pessoa" value={returnTicketCostPerPersonBrl} />
          <input type="hidden" name="data_limite_passagem_volta" value={computedReturnLimitDate} />
          <input type="hidden" name="passagem_volta_paga" value={returnTicketPaid ? "true" : "false"} />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando…" : "Salvar Alterações"} <Check className="size-3.5" />
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
