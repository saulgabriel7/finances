"use client";

import { FormEvent, useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Plus, Target, Trash2, UserRound, Users } from "lucide-react";
import { deleteMemberGoal, saveMemberGoal, updateMemberGoalReserve, updateProfile } from "@/app/(app)/configuracoes/actions";
import { EditMissionDialog } from "@/components/finance/edit-mission-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/toaster";
import type { EquipeMissao, IntegranteEquipe, MemberFinancialGoal, MemberGoalSummary } from "@/lib/types";

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  const { toast } = useToast();

  useEffect(() => {
    if (state.success) toast({ title: state.success, variant: "success" });
    if (state.error) toast({ title: "Não foi possível salvar", description: state.error, variant: "error" });
  }, [state, toast]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><UserRound className="size-4 text-primary" /> Dados pessoais</CardTitle>
        <CardDescription>Atualize o nome exibido no Fechou!. O e-mail é administrado pela sua conta de acesso.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor="profile-name">Nome</Label>
            <Input id="profile-name" name="nome" defaultValue={name} autoComplete="name" required maxLength={100} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-email">E-mail</Label>
            <Input id="profile-email" value={email} readOnly disabled />
          </div>
          <Button type="submit" disabled={pending}>{pending ? "Salvando…" : "Salvar perfil"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function GoalDialog({ integrantes }: { integrantes: IntegranteEquipe[] }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"periodo" | "total">("periodo");
  const [periodValue, setPeriodValue] = useState("");
  const [duration, setDuration] = useState("");
  const [state, action, pending] = useActionState(saveMemberGoal, {});
  const router = useRouter();
  const { toast } = useToast();
  const calculated = (Number(periodValue) || 0) * (Number(duration) || 0);

  useEffect(() => {
    if (state.success) {
      toast({ title: state.success, variant: "success" });
      const timer = window.setTimeout(() => setOpen(false), 0);
      router.refresh();
      return () => window.clearTimeout(timer);
    } else if (state.error) {
      toast({ title: "Não foi possível salvar", description: state.error, variant: "error" });
    }
  }, [router, state, toast]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={integrantes.length === 0}><Plus className="size-4" /> Adicionar meta</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova meta individual</DialogTitle>
          <DialogDescription>Cadastre um custo recorrente por período ou um valor total direto.</DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4 pt-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="goal-member">Integrante</Label>
              <select id="goal-member" name="integrante_id" required className="h-11 w-full cursor-pointer rounded-lg border border-input bg-background px-3 text-sm">
                {integrantes.map((member) => <option key={member.id} value={member.id}>{member.nome}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="goal-name">Nome da meta</Label>
              <Input id="goal-name" name="nome" placeholder="Ex.: Estadia" required maxLength={100} autoComplete="off" />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Forma de cálculo</legend>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setType("periodo")} className={`cursor-pointer rounded-lg border p-3 text-sm ${type === "periodo" ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-accent"}`}>Por período</button>
              <button type="button" onClick={() => setType("total")} className={`cursor-pointer rounded-lg border p-3 text-sm ${type === "total" ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-accent"}`}>Valor total</button>
            </div>
          </fieldset>
          <input type="hidden" name="tipo_calculo" value={type} />

          {type === "periodo" ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="goal-period-value">Valor por período</Label>
                <Input id="goal-period-value" name="valor_periodo" type="number" min="0.01" step="0.01" value={periodValue} onChange={(event) => setPeriodValue(event.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal-duration">Duração</Label>
                <Input id="goal-duration" name="quantidade_periodos" type="number" min="1" step="1" value={duration} onChange={(event) => setDuration(event.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goal-unit">Unidade</Label>
                <select id="goal-unit" name="unidade_periodo" className="h-11 w-full cursor-pointer rounded-lg border border-input bg-background px-3 text-sm" required>
                  <option value="dias">dias</option>
                  <option value="semanas">semanas</option>
                  <option value="meses">meses</option>
                  <option value="parcelas">parcelas</option>
                </select>
              </div>
              <p className="sm:col-span-3 rounded-lg bg-accent p-3 text-sm text-muted-foreground">Total calculado: <strong className="text-foreground">{money.format(calculated)}</strong></p>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="goal-total">Valor total necessário</Label>
              <Input id="goal-total" name="valor_total" type="number" min="0.01" step="0.01" required />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="goal-reserve">Reserva disponível agora</Label>
            <Input id="goal-reserve" name="reserva_atual" type="number" min="0" step="0.01" defaultValue="0" required />
          </div>
          <div className="flex justify-end"><Button type="submit" disabled={pending}>{pending ? "Salvando…" : "Salvar meta"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Trend({ summary }: { summary: MemberGoalSummary }) {
  if (summary.tendencia === "aumentou") return <span className="inline-flex items-center gap-1 text-positive"><ArrowUpRight className="size-3.5" /> aumentou</span>;
  if (summary.tendencia === "diminuiu") return <span className="inline-flex items-center gap-1 text-negative"><ArrowDownRight className="size-3.5" /> diminuiu</span>;
  return <span className="inline-flex items-center gap-1 text-muted-foreground"><ArrowRight className="size-3.5" /> sem mudança</span>;
}

function MemberGoalCard({ summary }: { summary: MemberGoalSummary }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  function updateReserve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await updateMemberGoalReserve(formData);
      toast({ title: result.success ?? "Não foi possível atualizar", description: result.error, variant: result.error ? "error" : "success" });
      if (result.success) router.refresh();
    });
  }

  function removeGoal(goal: MemberFinancialGoal) {
    if (!window.confirm(`Excluir a meta “${goal.nome}”? O histórico desta meta também será removido.`)) return;
    const formData = new FormData();
    formData.set("id", goal.id);
    startTransition(async () => {
      const result = await deleteMemberGoal(formData);
      toast({ title: result.success ?? "Não foi possível excluir", description: result.error, variant: result.error ? "error" : "success" });
      if (result.success) router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>{summary.integrante.nome}</CardTitle>
            <CardDescription>{summary.metas.length} meta(s) · tendência <Trend summary={summary} /></CardDescription>
          </div>
          <Badge className="border-primary/30 bg-primary/10 text-primary">{summary.percentual.toFixed(0)}% garantido</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Progress value={summary.percentual} className="h-2.5" />
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-accent/50 p-3"><p className="text-xs text-muted-foreground">Reserva atual</p><p className="mt-1 font-semibold tabular-nums">{money.format(summary.reservaTotal)}</p></div>
          <div className="rounded-lg bg-accent/50 p-3"><p className="text-xs text-muted-foreground">Meta total</p><p className="mt-1 font-semibold tabular-nums">{money.format(summary.metaTotal)}</p></div>
        </div>

        {summary.metas.length > 0 ? (
          <div className="divide-y divide-border rounded-xl border border-border">
            {summary.metas.map((goal) => (
              <div key={goal.id} className="space-y-3 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{goal.nome}</p>
                    <p className="text-xs text-muted-foreground">
                      {goal.tipo_calculo === "periodo" ? `${money.format(goal.valor_periodo ?? 0)} × ${goal.quantidade_periodos} ${goal.unidade_periodo}` : "Valor total direto"} · meta {money.format(goal.valor_total)}
                    </p>
                  </div>
                  <button type="button" onClick={() => removeGoal(goal)} disabled={pending} className="cursor-pointer rounded-md p-2 text-muted-foreground hover:bg-destructive/10 hover:text-negative" aria-label={`Excluir meta ${goal.nome}`}><Trash2 className="size-4" /></button>
                </div>
                <form onSubmit={updateReserve} className="flex items-end gap-2">
                  <input type="hidden" name="id" value={goal.id} />
                  <div className="min-w-0 flex-1 space-y-1"><Label htmlFor={`reserve-${goal.id}`} className="text-xs">Reserva desta meta</Label><Input id={`reserve-${goal.id}`} name="reserva_atual" type="number" min="0" step="0.01" defaultValue={goal.reserva_atual} className="h-9" /></div>
                  <Button type="submit" size="sm" disabled={pending}>Atualizar</Button>
                </form>
              </div>
            ))}
          </div>
        ) : <p className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">Nenhuma meta cadastrada para este integrante.</p>}
      </CardContent>
    </Card>
  );
}

export function SettingsClient({
  profileName,
  email,
  equipe,
  integrantes,
  summaries,
}: {
  profileName: string;
  email: string;
  equipe: EquipeMissao | null;
  integrantes: IntegranteEquipe[];
  summaries: MemberGoalSummary[];
}) {
  const totals = useMemo(() => summaries.reduce((acc, summary) => ({ goal: acc.goal + summary.metaTotal, reserve: acc.reserve + summary.reservaTotal }), { goal: 0, reserve: 0 }), [summaries]);

  return (
    <div className="space-y-6">
      <ProfileForm name={profileName} email={email} />
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-4">
          <div><CardTitle className="flex items-center gap-2"><Users className="size-4 text-primary" /> Dados da equipe</CardTitle><CardDescription className="mt-1">{equipe ? `${equipe.nome_equipe} · ${equipe.pais_destino} · ${integrantes.length} integrante(s)` : "Equipe ainda não configurada."}</CardDescription></div>
          <EditMissionDialog equipe={equipe} integrantes={integrantes} />
        </CardHeader>
      </Card>
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="flex items-center gap-2 text-xl font-semibold"><Target className="size-5 text-primary" /> Preparação financeira individual</h2><p className="mt-1 text-sm text-muted-foreground">Separado do caixa operacional da equipe. Total reservado: {money.format(totals.reserve)} de {money.format(totals.goal)}.</p></div>
          <GoalDialog integrantes={integrantes} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">{summaries.map((summary) => <MemberGoalCard key={summary.integrante.id} summary={summary} />)}</div>
      </section>
    </div>
  );
}
