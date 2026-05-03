import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/auth/AuthContext";
import { brl, daysBetween } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, MessageCircle, Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BlockedNotice } from "@/components/BlockedNotice";

export const Route = createFileRoute("/app/fiados")({ component: Fiados });

type Fiado = {
  id: string; cliente_nome: string; telefone: string | null; valor: number;
  data_divida: string; data_vencimento: string | null; status: "pendente"|"pago"; observacao: string | null;
};

function Fiados() {
  const { profile, user } = useAuth();
  const blocked = profile?.status !== "active";
  const [list, setList] = useState<Fiado[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    cliente_nome: "", telefone: "", valor: "",
    data_divida: new Date().toISOString().slice(0, 10), data_vencimento: "", observacao: "",
  });

  const load = async () => {
    const { data } = await supabase.from("fiados").select("*").order("data_divida", { ascending: false });
    setList((data ?? []) as Fiado[]);
  };
  useEffect(() => { if (!blocked) load(); }, [blocked]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked) return;
    const valor = Number(form.valor.replace(",", "."));
    if (!valor || !form.cliente_nome) return toast.error("Preencha os campos");
    const { error } = await supabase.from("fiados").insert({
      user_id: user!.id, cliente_nome: form.cliente_nome, telefone: form.telefone || null,
      valor, data_divida: form.data_divida, data_vencimento: form.data_vencimento || null,
      observacao: form.observacao || null,
    });
    if (error) return toast.error("Erro ao salvar");
    toast.success("Fiado adicionado"); setOpen(false);
    setForm({ cliente_nome: "", telefone: "", valor: "", data_divida: new Date().toISOString().slice(0, 10), data_vencimento: "", observacao: "" });
    load();
  };

  const marcarPago = async (id: string) => {
    await supabase.from("fiados").update({ status: "pago" }).eq("id", id);
    toast.success("Marcado como pago"); load();
  };
  const remover = async (id: string) => {
    if (!confirm("Excluir?")) return;
    await supabase.from("fiados").delete().eq("id", id); load();
  };

  const cobrar = (f: Fiado) => {
    const tel = (f.telefone || "").replace(/\D/g, "");
    if (!tel) return toast.error("Cliente sem telefone");
    const msg = encodeURIComponent(`Olá ${f.cliente_nome}, você está devendo ${brl(Number(f.valor))} referente ao dia ${new Date(f.data_divida).toLocaleDateString("pt-BR")}. Pode pagar hoje?`);
    window.open(`https://wa.me/55${tel}?text=${msg}`, "_blank");
  };

  if (blocked) return <BlockedNotice feature="Controle de fiado" />;

  const pendentes = list.filter((f) => f.status === "pendente");
  const total = pendentes.reduce((s, f) => s + Number(f.valor), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Fiados</h1>
          <p className="text-muted-foreground">Controle quem te deve</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" />Novo fiado</Button></DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Novo fiado</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div><Label>Nome do cliente</Label><Input required value={form.cliente_nome} onChange={(e) => setForm({ ...form, cliente_nome: e.target.value })} /></div>
              <div><Label>WhatsApp (DDD + número)</Label><Input value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} placeholder="11999999999" /></div>
              <div><Label>Valor</Label><Input type="number" step="0.01" required value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Data da dívida</Label><Input type="date" required value={form.data_divida} onChange={(e) => setForm({ ...form, data_divida: e.target.value })} /></div>
                <div><Label>Vencimento</Label><Input type="date" value={form.data_vencimento} onChange={(e) => setForm({ ...form, data_vencimento: e.target.value })} /></div>
              </div>
              <div><Label>Observação</Label><Textarea rows={2} value={form.observacao} onChange={(e) => setForm({ ...form, observacao: e.target.value })} /></div>
              <Button type="submit" className="w-full">Adicionar</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="text-sm text-muted-foreground">Total a receber</div>
          <div className="text-2xl md:text-3xl font-bold text-warning-foreground mt-1">{brl(total)}</div>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="text-sm text-muted-foreground">Clientes devendo</div>
          <div className="text-2xl md:text-3xl font-bold mt-1">{pendentes.length}</div>
        </div>
      </div>

      {total > 0 && (
        <div className="rounded-xl bg-warning/15 text-warning-foreground p-3 text-sm">
          Você tem <strong>{brl(total)}</strong> parado em fiado.
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl">
        {list.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">Nenhum fiado registrado.</div>
        ) : (
          <ul className="divide-y divide-border">
            {list.map((f) => (
              <li key={f.id} className="p-4 flex items-center gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{f.cliente_nome}</div>
                  <div className="text-xs text-muted-foreground">
                    {f.status === "pendente"
                      ? `Há ${daysBetween(f.data_divida)} dias devendo`
                      : "Pago"}
                    {f.observacao ? ` · ${f.observacao}` : ""}
                  </div>
                </div>
                <div className={`font-semibold ${f.status === "pendente" ? "text-destructive" : "text-success"}`}>
                  {brl(Number(f.valor))}
                </div>
                <div className="flex gap-1 flex-wrap">
                  {f.status === "pendente" && f.telefone && (
                    <Button size="sm" variant="outline" onClick={() => cobrar(f)}>
                      <MessageCircle className="h-4 w-4 mr-1" />WhatsApp
                    </Button>
                  )}
                  {f.status === "pendente" && (
                    <Button size="sm" onClick={() => marcarPago(f.id)}>
                      <Check className="h-4 w-4 mr-1" />Pago
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" onClick={() => remover(f.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
