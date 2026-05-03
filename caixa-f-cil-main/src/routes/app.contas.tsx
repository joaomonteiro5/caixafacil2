import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/auth/AuthContext";
import { brl, daysBetween } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Check, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { BlockedNotice } from "@/components/BlockedNotice";

export const Route = createFileRoute("/app/contas")({ component: Contas });

type Conta = { id: string; nome: string; valor: number; vencimento: string; status: "pendente"|"pago" };

function Contas() {
  const { profile, user } = useAuth();
  const blocked = profile?.status !== "active";
  const [list, setList] = useState<Conta[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ nome: "", valor: "", vencimento: new Date().toISOString().slice(0,10) });

  const load = async () => {
    const { data } = await supabase.from("contas").select("*").order("vencimento");
    setList((data ?? []) as Conta[]);
  };
  useEffect(() => { if (!blocked) load(); }, [blocked]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valor = Number(form.valor.replace(",", "."));
    if (!valor || !form.nome) return toast.error("Preencha");
    const { error } = await supabase.from("contas").insert({ user_id: user!.id, nome: form.nome, valor, vencimento: form.vencimento });
    if (error) return toast.error("Erro");
    toast.success("Conta adicionada"); setOpen(false);
    setForm({ nome: "", valor: "", vencimento: new Date().toISOString().slice(0,10) });
    load();
  };

  const pagar = async (id: string) => { await supabase.from("contas").update({ status: "pago" }).eq("id", id); load(); };
  const remover = async (id: string) => { if (confirm("Excluir?")) { await supabase.from("contas").delete().eq("id", id); load(); } };

  if (blocked) return <BlockedNotice feature="Contas a pagar" />;

  const pendentes = list.filter((c) => c.status === "pendente");
  const total = pendentes.reduce((s, c) => s + Number(c.valor), 0);
  const amanha = pendentes.filter((c) => daysBetween(new Date(), c.vencimento) === 1).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Contas a pagar</h1>
          <p className="text-muted-foreground">Não esqueça nenhuma conta</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Nova conta</Button></DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Nova conta</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div><Label>Nome</Label><Input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Ex: Aluguel" /></div>
              <div><Label>Valor</Label><Input required type="number" step="0.01" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} /></div>
              <div><Label>Vencimento</Label><Input required type="date" value={form.vencimento} onChange={(e) => setForm({ ...form, vencimento: e.target.value })} /></div>
              <Button type="submit" className="w-full">Adicionar</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {amanha > 0 && (
        <div className="rounded-xl bg-warning/15 text-warning-foreground p-3 text-sm flex gap-2 items-center">
          <AlertTriangle className="h-4 w-4" />
          Você tem {amanha} conta(s) para pagar amanhã. Se atrasar, pode pagar multa.
        </div>
      )}
      {total > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="text-sm text-muted-foreground">Total pendente</div>
          <div className="text-2xl md:text-3xl font-bold text-destructive mt-1">{brl(total)}</div>
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl">
        {list.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">Nenhuma conta registrada.</div>
        ) : (
          <ul className="divide-y divide-border">
            {list.map((c) => {
              const dias = daysBetween(new Date(), c.vencimento);
              return (
                <li key={c.id} className="p-4 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{c.nome}</div>
                    <div className="text-xs text-muted-foreground">
                      Vence {new Date(c.vencimento).toLocaleDateString("pt-BR")}
                      {c.status === "pendente" && (dias < 0 ? ` · atrasada ${Math.abs(dias)} dias` : dias === 0 ? " · hoje" : ` · em ${dias} dias`)}
                    </div>
                  </div>
                  <div className={`font-semibold ${c.status === "pago" ? "text-success" : dias < 0 ? "text-destructive" : ""}`}>{brl(Number(c.valor))}</div>
                  {c.status === "pendente" && <Button size="sm" onClick={() => pagar(c.id)}><Check className="h-4 w-4 mr-1" />Pago</Button>}
                  <Button size="icon" variant="ghost" onClick={() => remover(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
