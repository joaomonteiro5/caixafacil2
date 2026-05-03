import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { brl, CATEGORIAS } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowDownRight, ArrowUpRight, Pencil, Plus, Trash2, Download, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { BlockedNotice } from "@/components/BlockedNotice";

export const Route = createFileRoute("/app/lancamentos")({ component: Lancamentos });

type Tx = {
  id: string; tipo: "entrada" | "saida"; valor: number;
  categoria: string; data: string; descricao: string | null;
};

function Lancamentos() {
  const { profile, user } = useAuth();
  const blocked = profile?.status !== "active";
  const [list, setList] = useState<Tx[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Tx | null>(null);
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [filtroCat, setFiltroCat] = useState<string>("todas");
  const [trava, setTrava] = useState<string | null>(null);

  const [form, setForm] = useState({
    tipo: "entrada" as "entrada" | "saida",
    valor: "", categoria: "Vendas",
    data: new Date().toISOString().slice(0, 10),
    descricao: "",
  });

  const load = async () => {
    const { data } = await supabase.from("transacoes").select("*").order("data", { ascending: false });
    setList((data ?? []) as Tx[]);
  };
  useEffect(() => { if (!blocked) load(); }, [blocked]);

  const resetForm = () => {
    setForm({ tipo: "entrada", valor: "", categoria: "Vendas", data: new Date().toISOString().slice(0, 10), descricao: "" });
    setEditing(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked) return toast.error("Acesso bloqueado");
    const valorNum = Number(form.valor.replace(",", "."));
    if (!valorNum || valorNum <= 0) return toast.error("Valor inválido");

    // Trava de gastos
    if (form.tipo === "saida" && !editing) {
      const saidas = list.filter((t) => t.tipo === "saida").map((t) => Number(t.valor));
      if (saidas.length >= 3) {
        const media = saidas.reduce((a, b) => a + b, 0) / saidas.length;
        if (valorNum > media * 2) setTrava(`Você está gastando acima do normal (média ${brl(media)}).`);
      }
    }

    const payload = {
      user_id: user!.id, tipo: form.tipo, valor: valorNum,
      categoria: form.categoria, data: form.data, descricao: form.descricao || null,
    };
    const { error } = editing
      ? await supabase.from("transacoes").update(payload).eq("id", editing.id)
      : await supabase.from("transacoes").insert(payload);
    if (error) return toast.error("Erro ao salvar");
    toast.success(editing ? "Lançamento atualizado" : "Lançamento adicionado");
    setOpen(false); resetForm(); load();
  };

  const remove = async (id: string) => {
    if (blocked) return;
    if (!confirm("Excluir este lançamento?")) return;
    const { error } = await supabase.from("transacoes").delete().eq("id", id);
    if (error) return toast.error("Erro ao excluir");
    toast.success("Lançamento excluído"); load();
  };

  const startEdit = (t: Tx) => {
    setEditing(t);
    setForm({
      tipo: t.tipo, valor: String(t.valor), categoria: t.categoria,
      data: t.data, descricao: t.descricao ?? "",
    });
    setOpen(true);
  };

  const filtered = useMemo(() => list.filter((t) =>
    (filtroTipo === "todos" || t.tipo === filtroTipo) &&
    (filtroCat === "todas" || t.categoria === filtroCat)
  ), [list, filtroTipo, filtroCat]);

  const exportCSV = () => {
    if (blocked) return;
    const rows = [["Data", "Tipo", "Categoria", "Valor", "Descrição"]];
    filtered.forEach((t) => rows.push([t.data, t.tipo, t.categoria, String(t.valor), t.descricao ?? ""]));
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `lancamentos-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  if (blocked) return <BlockedNotice feature="Lançamentos" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Lançamentos</h1>
          <p className="text-muted-foreground">Suas entradas e saídas</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCSV}><Download className="h-4 w-4 mr-2" />Exportar</Button>
          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" />Novo lançamento</Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} lançamento</DialogTitle></DialogHeader>
              <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant={form.tipo === "entrada" ? "default" : "outline"}
                    onClick={() => setForm({ ...form, tipo: "entrada" })}>Entrada</Button>
                  <Button type="button" variant={form.tipo === "saida" ? "default" : "outline"}
                    onClick={() => setForm({ ...form, tipo: "saida" })}>Saída</Button>
                </div>
                <div>
                  <Label>Valor (R$)</Label>
                  <Input type="number" step="0.01" required value={form.valor}
                    onChange={(e) => setForm({ ...form, valor: e.target.value })} />
                </div>
                <div>
                  <Label>Categoria</Label>
                  <Select value={form.categoria} onValueChange={(v) => setForm({ ...form, categoria: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CATEGORIAS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Data</Label>
                  <Input type="date" required value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
                </div>
                <div>
                  <Label>Descrição (opcional)</Label>
                  <Textarea rows={2} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
                </div>
                {trava && (
                  <div className="text-xs bg-warning/15 text-warning-foreground rounded-lg p-2 flex gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />{trava}
                  </div>
                )}
                <Button type="submit" className="w-full">{editing ? "Salvar" : "Adicionar"}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-card border border-border rounded-2xl p-4">
        <div>
          <Label className="text-xs">Tipo</Label>
          <Select value={filtroTipo} onValueChange={setFiltroTipo}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="entrada">Entradas</SelectItem>
              <SelectItem value="saida">Saídas</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Categoria</Label>
          <Select value={filtroCat} onValueChange={setFiltroCat}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas</SelectItem>
              {CATEGORIAS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">
            Nenhum lançamento encontrado. Adicione o primeiro!
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((t) => (
              <li key={t.id} className="p-4 flex items-center gap-3">
                <div className={`h-10 w-10 rounded-xl grid place-items-center ${t.tipo === "entrada" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>
                  {t.tipo === "entrada" ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{t.categoria}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {new Date(t.data).toLocaleDateString("pt-BR")}{t.descricao ? ` · ${t.descricao}` : ""}
                  </div>
                </div>
                <div className={`font-semibold ${t.tipo === "entrada" ? "text-success" : "text-destructive"}`}>
                  {t.tipo === "entrada" ? "+" : "-"}{brl(Number(t.valor))}
                </div>
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" onClick={() => startEdit(t)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => remove(t.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
