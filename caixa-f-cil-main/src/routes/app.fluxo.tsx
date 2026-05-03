import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/auth/AuthContext";
import { brl } from "@/lib/format";
import { BlockedNotice } from "@/components/BlockedNotice";
import { AlertTriangle, TrendingDown, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/app/fluxo")({ component: Fluxo });

type Tx = { tipo: "entrada"|"saida"; valor: number; data: string };
type Conta = { valor: number; vencimento: string; status: string };
type Fiado = { valor: number; data_vencimento: string | null; status: string };

function Fluxo() {
  const { profile } = useAuth();
  const blocked = profile?.status !== "active";
  const [txs, setTxs] = useState<Tx[]>([]);
  const [contas, setContas] = useState<Conta[]>([]);
  const [fiados, setFiados] = useState<Fiado[]>([]);

  useEffect(() => {
    if (blocked) return;
    Promise.all([
      supabase.from("transacoes").select("tipo,valor,data"),
      supabase.from("contas").select("valor,vencimento,status").eq("status", "pendente"),
      supabase.from("fiados").select("valor,data_vencimento,status").eq("status", "pendente"),
    ]).then(([t, c, f]) => {
      setTxs((t.data ?? []) as Tx[]);
      setContas((c.data ?? []) as Conta[]);
      setFiados((f.data ?? []) as Fiado[]);
    });
  }, [blocked]);

  const dias = useMemo(() => {
    const saldoAtual = txs.reduce((s, t) => s + (t.tipo === "entrada" ? Number(t.valor) : -Number(t.valor)), 0);
    const today = new Date(); today.setHours(0,0,0,0);
    const arr: { data: string; entradas: number; saidas: number; saldo: number }[] = [];
    let saldo = saldoAtual;
    for (let i = 0; i < 30; i++) {
      const d = new Date(today); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const entFut = fiados.filter((f) => f.data_vencimento === iso).reduce((s, x) => s + Number(x.valor), 0);
      const saiFut = contas.filter((c) => c.vencimento === iso).reduce((s, x) => s + Number(x.valor), 0);
      saldo = saldo + entFut - saiFut;
      arr.push({ data: iso, entradas: entFut, saidas: saiFut, saldo });
    }
    return arr;
  }, [txs, contas, fiados]);

  const diasNeg = dias.findIndex((d) => d.saldo < 0);
  const totalContas = contas.reduce((s, c) => s + Number(c.valor), 0);

  if (blocked) return <BlockedNotice feature="Fluxo de caixa" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Fluxo de caixa</h1>
        <p className="text-muted-foreground">Próximos 30 dias</p>
      </div>

      {diasNeg >= 0 ? (
        <div className="rounded-2xl bg-destructive/10 border border-destructive/30 text-destructive p-4 flex gap-3">
          <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0" />
          <div className="text-sm">
            <strong>Atenção:</strong> seu dinheiro pode acabar em <strong>{diasNeg} dias</strong>. Você tem {brl(totalContas)} em contas pendentes.
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-success/10 border border-success/30 text-success p-4 flex gap-3">
          <TrendingUp className="h-5 w-5 mt-0.5 shrink-0" />
          <div className="text-sm"><strong>Tudo certo!</strong> Seu caixa segue positivo nos próximos 30 dias.</div>
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr className="text-left">
              <th className="p-3">Dia</th>
              <th className="p-3">Entradas previstas</th>
              <th className="p-3">Saídas previstas</th>
              <th className="p-3">Saldo previsto</th>
            </tr>
          </thead>
          <tbody>
            {dias.slice(0, 14).map((d) => (
              <tr key={d.data} className={`border-t border-border ${d.saldo < 0 ? "bg-destructive/5" : ""}`}>
                <td className="p-3">{new Date(d.data).toLocaleDateString("pt-BR")}</td>
                <td className="p-3 text-success">{d.entradas ? `+${brl(d.entradas)}` : "—"}</td>
                <td className="p-3 text-destructive">{d.saidas ? `-${brl(d.saidas)}` : "—"}</td>
                <td className={`p-3 font-semibold ${d.saldo < 0 ? "text-destructive" : ""}`}>{brl(d.saldo)} {d.saldo < 0 && <TrendingDown className="inline h-3 w-3" />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
