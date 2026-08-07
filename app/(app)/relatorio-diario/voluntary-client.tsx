"use client";

import { useMemo, useState } from "react";
import { Calendar, CheckCircle2, Download, History, LoaderCircle, Plus, Save, Settings, Trash2, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toaster";
import type { IntegranteEquipe, VoluntaryReportEntry, VoluntaryReportField, VoluntaryFieldType } from "@/lib/types";
import { saveVoluntaryConfig, saveVoluntaryDailyEntry } from "./actions";

export function VoluntaryClient({
  initialFields,
  initialReports,
  integrantes = [],
}: {
  initialFields: VoluntaryReportField[];
  initialReports: VoluntaryReportEntry[];
  integrantes?: IntegranteEquipe[];
}) {
  const [activeTab, setActiveTab] = useState<"diario" | "config" | "historico">("diario");
  const [fields, setFields] = useState<VoluntaryReportField[]>(initialFields);
  const [reports, setReports] = useState<VoluntaryReportEntry[]>(initialReports);

  // Form Lançamento Diário State
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedMember, setSelectedMember] = useState<string>(integrantes[0]?.nome || "Geral da Equipe");
  const [filterMember, setFilterMember] = useState<string>("todos");
  const [draftAnswers, setDraftAnswers] = useState<Record<string, Record<string, string | number | boolean>>>({});
  const [savingDaily, setSavingDaily] = useState(false);

  // Form Config de Campos State
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldType, setNewFieldType] = useState<VoluntaryFieldType>("numeric");
  const [newFieldDesc, setNewFieldDesc] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);

  const { toast } = useToast();

  const reportKey = `${selectedDate}_${selectedMember}`;

  // Carrega respostas salvas do relatório da data e integrante selecionado
  const currentReport = useMemo(() => {
    return reports.find((r) => r.data === selectedDate && (r.nome_integrante || "Geral da Equipe") === selectedMember);
  }, [reports, selectedDate, selectedMember]);

  // Respostas ativas para a data + integrante selecionado
  const currentAnswers = useMemo(() => {
    if (draftAnswers[reportKey] !== undefined) {
      return draftAnswers[reportKey];
    }
    return currentReport?.respostas || {};
  }, [draftAnswers, reportKey, currentReport]);

  function updateAnswer(fieldKey: string, value: string | number | boolean) {
    setDraftAnswers((prev) => ({
      ...prev,
      [reportKey]: {
        ...(prev[reportKey] || currentReport?.respostas || {}),
        [fieldKey]: value,
      },
    }));
  }

  // Relatórios filtrados por integrante no histórico
  const filteredReports = useMemo(() => {
    if (filterMember === "todos") return reports;
    return reports.filter((r) => (r.nome_integrante || "Geral da Equipe") === filterMember);
  }, [reports, filterMember]);

  // Totais acumulados dos campos numéricos para o mês atual
  const monthlyTotals = useMemo(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthReports = filteredReports.filter((r) => r.data.startsWith(currentMonth));

    const numericFields = fields.filter((f) => f.tipo === "numeric");
    const totals: Record<string, number> = {};

    for (const f of numericFields) {
      totals[f.nome] = monthReports.reduce((sum, r) => {
        const val = Number(r.respostas[f.nome] ?? r.respostas[f.id] ?? 0);
        return sum + (Number.isFinite(val) ? val : 0);
      }, 0);
    }

    return totals;
  }, [filteredReports, fields]);

  // Handlers para o Lançamento Diário
  async function handleSaveDaily() {
    try {
      setSavingDaily(true);
      const res = await saveVoluntaryDailyEntry(selectedDate, currentAnswers, selectedMember);
      if (res.error) {
        toast({ title: "Erro ao salvar", description: res.error, variant: "error" });
      } else {
        toast({ title: "Relatório Salvo!", description: res.success, variant: "success" });
        setReports((prev) => {
          const idx = prev.findIndex((r) => r.data === selectedDate && (r.nome_integrante || "Geral da Equipe") === selectedMember);
          const newEntry: VoluntaryReportEntry = {
            id: currentReport?.id || crypto.randomUUID(),
            user_id: "",
            data: selectedDate,
            nome_integrante: selectedMember,
            respostas: currentAnswers,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = newEntry;
            return copy;
          }
          return [newEntry, ...prev];
        });
      }
    } catch {
      toast({ title: "Erro", description: "Não foi possível salvar.", variant: "error" });
    } finally {
      setSavingDaily(false);
    }
  }

  // Handlers para Configuração de Campos
  async function handleAddField() {
    if (!newFieldName.trim()) return;
    const newField: VoluntaryReportField = {
      id: crypto.randomUUID(),
      nome: newFieldName.trim(),
      tipo: newFieldType,
      descricao: newFieldDesc.trim() || undefined,
    };
    const updated = [...fields, newField];
    setFields(updated);
    setNewFieldName("");
    setNewFieldDesc("");
    setNewFieldType("numeric");

    try {
      setSavingConfig(true);
      await saveVoluntaryConfig(updated);
      toast({ title: "Campo adicionado", description: "Configuração atualizada com sucesso.", variant: "success" });
    } catch {
      toast({ title: "Erro", description: "Não foi possível atualizar a configuração.", variant: "error" });
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleRemoveField(id: string) {
    const updated = fields.filter((f) => f.id !== id);
    setFields(updated);
    try {
      setSavingConfig(true);
      await saveVoluntaryConfig(updated);
      toast({ title: "Campo removido", description: "Configuração atualizada.", variant: "success" });
    } catch {
      toast({ title: "Erro", description: "Erro ao remover campo.", variant: "error" });
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleExportReportPDF(entry: VoluntaryReportEntry) {
    try {
      const res = await fetch("/api/export-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipoRelatorio: "testemunho",
          dataRelatorio: entry.data,
          nomeIntegrante: entry.nome_integrante || "Geral da Equipe",
          respostas: entry.respostas,
        }),
      });
      if (!res.ok) throw new Error("Erro ao gerar PDF");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `relatorio-testemunho-${entry.data}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Não foi possível gerar o PDF.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Navegação de Abas */}
      <div className="flex overflow-x-auto border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab("diario")}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition cursor-pointer ${
            activeTab === "diario" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Calendar className="size-4" /> Lançamento Diário
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("config")}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition cursor-pointer ${
            activeTab === "config" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Settings className="size-4" /> Configuração de Campos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("historico")}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition cursor-pointer ${
            activeTab === "historico" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <History className="size-4" /> Histórico & Acumulado
        </button>
      </div>

      {/* ABA 1: LANÇAMENTO DIÁRIO */}
      {activeTab === "diario" && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Calendar className="size-5 text-primary" /> Registrar Atividade de Testemunho
                </CardTitle>
                <CardDescription className="mt-1">
                  Selecione a data, o integrante e preencha o relatório diário.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Integrante</Label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm cursor-pointer sm:w-auto"
                    value={selectedMember}
                    onChange={(e) => setSelectedMember(e.target.value)}
                  >
                    <option value="Geral da Equipe">Toda a Equipe (Geral)</option>
                    {integrantes.map((m) => (
                      <option key={m.id} value={m.nome}>{m.nome}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Data do Relatório</Label>
                  <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {fields.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nenhum campo configurado. Vá até a aba &quot;Configuração de Campos&quot; para definir seus itens.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {fields.map((f) => (
                    <div key={f.id} className="space-y-2 rounded-xl border border-border p-4 bg-card shadow-xs">
                      <Label className="text-sm font-semibold flex items-center justify-between">
                        <span>{f.nome}</span>
                        <Badge className="text-[10px] capitalize">
                          {f.tipo === "numeric" ? "Número" : f.tipo === "boolean" ? "Sim / Não" : "Texto"}
                        </Badge>
                      </Label>
                      {f.descricao && <p className="text-xs text-muted-foreground">{f.descricao}</p>}

                      {f.tipo === "numeric" && (
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          placeholder="0"
                          value={currentAnswers[f.nome] !== undefined ? String(currentAnswers[f.nome]) : ""}
                          onChange={(e) => updateAnswer(f.nome, Number(e.target.value))}
                        />
                      )}

                      {f.tipo === "text" && (
                        <Input
                          type="text"
                          placeholder="Digite aqui..."
                          value={currentAnswers[f.nome] !== undefined ? String(currentAnswers[f.nome]) : ""}
                          onChange={(e) => updateAnswer(f.nome, e.target.value)}
                        />
                      )}

                      {f.tipo === "boolean" && (
                        <select
                          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm cursor-pointer"
                          value={currentAnswers[f.nome] !== undefined ? String(currentAnswers[f.nome]) : "não"}
                          onChange={(e) => updateAnswer(f.nome, e.target.value)}
                        >
                          <option value="sim">Sim</option>
                          <option value="não">Não</option>
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <Button className="w-full gap-2 sm:w-auto cursor-pointer" onClick={handleSaveDaily} disabled={savingDaily || fields.length === 0}>
                {savingDaily ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                {savingDaily ? "Salvando…" : `Salvar Relatório de ${selectedMember}`}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 2: CONFIGURAÇÃO DE CAMPOS */}
      {activeTab === "config" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Settings className="size-5 text-primary" /> Adicionar Novo Campo Personalizado
              </CardTitle>
              <CardDescription>
                Defina quais perguntas ou métricas a equipe deseja preencher no relatório diário.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Nome do Campo</Label>
                  <Input
                    placeholder="Ex.: Horas na Atividade"
                    value={newFieldName}
                    onChange={(e) => setNewFieldName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Tipo de Dado</Label>
                  <select
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm cursor-pointer"
                    value={newFieldType}
                    onChange={(e) => setNewFieldType(e.target.value as VoluntaryFieldType)}
                  >
                    <option value="numeric">Numérico (Contador / Horas)</option>
                    <option value="text">Texto Curto / Observação</option>
                    <option value="boolean">Sim / Não (Checklist)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Descrição (Opcional)</Label>
                  <Input
                    placeholder="Ex.: Quantidade de publicações"
                    value={newFieldDesc}
                    onChange={(e) => setNewFieldDesc(e.target.value)}
                  />
                </div>
              </div>

              <Button className="gap-2 cursor-pointer" onClick={handleAddField} disabled={savingConfig || !newFieldName.trim()}>
                {savingConfig ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}
                Adicionar Campo
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Campos Atuais do Relatório ({fields.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {fields.length ? (
                <div className="divide-y divide-border">
                  {fields.map((f) => (
                    <div key={f.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="font-semibold text-sm">{f.nome}</p>
                        {f.descricao && <p className="text-xs text-muted-foreground">{f.descricao}</p>}
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className="capitalize text-xs">
                          {f.tipo === "numeric" ? "Numérico" : f.tipo === "boolean" ? "Sim / Não" : "Texto"}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => handleRemoveField(f.id)}
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-negative cursor-pointer transition-colors"
                          title="Remover campo"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">Nenhum campo cadastrado.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 3: HISTÓRICO & ACUMULADO */}
      {activeTab === "historico" && (
        <div className="space-y-6">
          {/* Filtro por Integrante no Histórico */}
          <Card>
            <CardHeader className="flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="size-4 text-primary" /> Filtrar Histórico por Integrante
              </CardTitle>
              <select
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs cursor-pointer sm:w-auto"
                value={filterMember}
                onChange={(e) => setFilterMember(e.target.value)}
              >
                <option value="todos">Todos os Integrantes ({reports.length} registros)</option>
                <option value="Geral da Equipe">Geral da Equipe</option>
                {integrantes.map((m) => (
                  <option key={m.id} value={m.nome}>{m.nome}</option>
                ))}
              </select>
            </CardHeader>
          </Card>

          {/* Totais do Mês */}
          <section>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Acumulado do Mês ({filterMember === "todos" ? "Toda a Equipe" : filterMember})
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(monthlyTotals).map(([nomeCampo, total]) => (
                <Card key={nomeCampo}>
                  <CardHeader className="pb-2">
                    <CardDescription className="text-xs">{nomeCampo}</CardDescription>
                    <CardTitle className="text-2xl font-bold text-primary tabular">{total}</CardTitle>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </section>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="size-5 text-primary" /> Histórico de Relatórios Enviados ({filteredReports.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {filteredReports.length ? (
                <div className="space-y-3">
                  {filteredReports.map((entry) => (
                    <div key={entry.id} className="flex flex-col justify-between gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center shadow-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="size-4 text-positive" />
                          <span className="font-semibold text-sm">Relatório do dia {entry.data}</span>
                          <Badge className="text-xs border-primary/30 text-primary">
                            {entry.nome_integrante || "Geral da Equipe"}
                          </Badge>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                          {Object.entries(entry.respostas || {}).map(([k, v]) => (
                            <span key={k} className="rounded-md bg-accent px-2 py-1 text-foreground font-medium">
                              <strong>{k}:</strong> {String(v)}
                            </span>
                          ))}
                        </div>
                      </div>
                      <Button size="sm" variant="outline" className="gap-1.5 self-start sm:self-auto cursor-pointer" onClick={() => handleExportReportPDF(entry)}>
                        <Download className="size-3.5" /> Exportar PDF
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">Nenhum relatório diário registrado ainda.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
