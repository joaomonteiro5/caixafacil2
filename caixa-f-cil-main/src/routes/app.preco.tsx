import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/auth/AuthContext";
import { brl } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calculator } from "lucide-react";
import { toast } from "sonner";
import { BlockedNotice } from "@/components/BlockedNotice";

export const Route = createFileRoute("/app/preco")({ component: Preco });

function Preco() {
  const { profile, user } = useAuth();
  const blocked = profile?.status !== "active";

  const [form, setForm] = useState({ nome: "", custo: "", margem: "30", taxas: "0", quantidade: "1" });
  const [resultado, setResultado] = useState<{ preco: number; lucro: number; msg: string; tom: "ok"|"alerta" } | null>(null);

  const calcular = async (e: React.FormEvent) => {
    e.preventDefault();
    const custo = Number(form.custo.replace(",", "."));
    const margem = Number(form.margem.replace(",", ".")) / 100;
    const taxas = Number(form.taxas.replace(",", ".")) || 0;
    const qtd = Number(form.quantidade) || 1;
    if (!custo || margem <= 0) return toast.error("Preencha custo e margem");

    // preço para que (preço - custo - taxas) / preço = margem  ⇒  preço = (custo+taxas)/(1-margem)
    const preco = (custo + taxas) / (1 - margem);
    const lucro = (preco - custo - taxas) * qtd;
    const ok = margem >= 0.2;
    const msg = ok ? "Esse preço pode gerar lucro saudável." : "Você está vendendo barato demais.";
    setResultado({ preco, lucro, msg, tom: ok ? "ok" : "alerta" });

    if (form.nome) {
      await supabase.from("precos_calculados").insert({
        user_id: user!.id, nome: form.nome, custo, margem: margem * 100,
        taxas, quantidade: qtd, preco_sugerido: preco, lucro_estimado: lucro,
      });
    }
  };

  if (blocked) return <BlockedNotice feature="Preço inteligente" />;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Preço inteligente</h1>
        <p className="text-muted-foreground">Calcule o preço justo do seu produto ou serviço</p>
      </div>

      <form onSubmit={calcular} className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div><Label>Nome do produto/serviço</Label><Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Ex: Marmita executiva" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Custo (R$)</Label><Input required type="number" step="0.01" value={form.custo} onChange={(e) => setForm({ ...form, custo: e.target.value })} /></div>
          <div><Label>Margem desejada (%)</Label><Input required type="number" step="0.1" value={form.margem} onChange={(e) => setForm({ ...form, margem: e.target.value })} /></div>
          <div><Label>Taxas adicionais (R$)</Label><Input type="number" step="0.01" value={form.taxas} onChange={(e) => setForm({ ...form, taxas: e.target.value })} /></div>
          <div><Label>Quantidade estimada</Label><Input type="number" value={form.quantidade} onChange={(e) => setForm({ ...form, quantidade: e.target.value })} /></div>
        </div>
        <Button type="submit" className="w-full"><Calculator className="h-4 w-4 mr-2" />Calcular preço</Button>
      </form>

      {resultado && (
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="text-sm text-muted-foreground">Preço sugerido</div>
          <div className="text-4xl font-bold text-primary mt-1">{brl(resultado.preco)}</div>
          <div className="mt-4 text-sm">Lucro estimado: <strong className="text-success">{brl(resultado.lucro)}</strong></div>
          <div className={`mt-4 rounded-xl p-3 text-sm ${
            resultado.tom === "ok" ? "bg-success/10 text-success" : "bg-warning/15 text-warning-foreground"
          }`}>{resultado.msg}</div>
        </div>
      )}
    </div>
  );
}
