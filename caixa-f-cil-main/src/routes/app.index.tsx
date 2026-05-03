import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { brl } from "@/lib/format";
import { ArrowDownRight, ArrowUpRight, Wallet, TrendingUp, AlertTriangle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CHECKOUT_URL } from "@/lib/format";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/app/")({ component: Dashboard });

type Tx = { id: string; tipo: "entrada" | "saida"; valor: number; categoria: string; data: string };

function Stat({ label, value, icon: Icon, tone = "default" }: { label: string; value: string; icon: any; tone?: "default" | "success" | "danger" | "info" }) {
  const tones: Record<string, string> = {
    default: "bg-muted text-foreground",
    success: "bg-success/15 text-success",
    danger: "bg-destructive/15 text-destructive",
    info: "bg-secondary/15 text-secondary",
  };
  return (
    <div className="bg-card border border-border rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className={`h-9 w-9 rounded-xl grid place-items-center ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="text-2xl md:text-3xl font-bold tracking-tight">{value}</div>
    </div>
  );
}

function Dashboard() {
  const { profile } = useAuth();
  const [txs, setTxs] = useState<Tx[]>([]);
  const [simples, setSimples] = useState(false);
  const blocked = profile?.status !== "active";

  useEffect(() => {
    supabase.from("transacoes").select("*").order("data", { ascending: false }).then(({ data }) => {
      setTxs((data ?? []) as Tx[]);
    });
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const monthTx = txs.filter((t) => {
      const d = new Date(t.data);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const today = new Date().toISOString().slice(0, 10);
    const todayTx = txs.filter((t) => t.data === today);
    const entradas = monthTx.filter((t) => t.tipo === "entrada").reduce((s, t) => s + Number(t.valor), 0);
    const saidas = monthTx.filter((t) => t.tipo === "saida").reduce((s, t) => s + Number(t.valor), 0);
    const saldo = txs.reduce((s, t) => s + (t.tipo === "entrada" ? Number(t.valor) : -Number(t.valor)), 0);
    const lucroHoje = todayTx.reduce((s, t) => s + (t.tipo === "entrada" ? Number(t.valor) : -Number(t.valor)), 0);
    const fatHoje = todayTx.filter((t) => t.tipo === "entrada").reduce((s, t) => s + Number(t.valor), 0);
    const gastoHoje = todayTx.filter((t) => t.tipo === "saida").reduce((s, t) => s + Number(t.valor), 0);
    return { entradas, saidas, saldo, lucroHoje, fatHoje, gastoHoje, lucroMes: entradas - saidas };
  }, [txs]);

  const mensagem = useMemo(() => {
    if (txs.length === 0) return null;
    if (stats.lucroMes < 0) return { tipo: "danger", txt: "Você está gastando mais do que ganhou neste mês." };
    if (stats.lucroHoje > 0) return { tipo: "success", txt: "Seu negócio deu lucro hoje! Continue assim." };
    if (stats.lucroMes === 0) return { tipo: "warn", txt: "Está empatando o mês — atenção para não entrar no vermelho." };
    return { tipo: "success", txt: "Seu mês está positivo. Bom trabalho!" };
  }, [stats, txs]);

  if (blocked) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Visão geral do seu caixa</p>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-warning/10 to-secondary/10 border border-border p-6 md:p-8">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-warning/20 grid place-items-center"><AlertTriangle className="h-6 w-6 text-warning-foreground" /></div>
            <div className="flex-1">
              <h2 className="text-xl font-bold">Acesso bloqueado</h2>
              <p className="text-muted-foreground mt-1 mb-4">
                Para liberar o CaixaFácil, finalize o pagamento. Após o administrador confirmar, todas as funções ficam disponíveis automaticamente.
              </p>
              <div className="flex flex-wrap gap-2">
                <a href={CHECKOUT_URL} target="_blank" rel="noreferrer">
                  <Button size="lg">Realizar pagamento</Button>
                </a>
                <Link to="/app/pagamento"><Button size="lg" variant="outline">Já realizei o pagamento</Button></Link>
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 opacity-50 pointer-events-none">
          <Stat label="Saldo atual" value={brl(0)} icon={Wallet} />
          <Stat label="Entradas do mês" value={brl(0)} icon={ArrowUpRight} tone="success" />
          <Stat label="Saídas do mês" value={brl(0)} icon={ArrowDownRight} tone="danger" />
          <Stat label="Lucro do mês" value={brl(0)} icon={TrendingUp} tone="info" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Resumo do seu negócio</p>
        </div>
        <Button variant={simples ? "default" : "outline"} onClick={() => setSimples((v) => !v)}>
          <Sparkles className="h-4 w-4 mr-2" /> Modo simples
        </Button>
      </div>

      {mensagem && (
        <div className={`rounded-2xl border p-4 text-sm font-medium ${
          mensagem.tipo === "success" ? "bg-success/10 border-success/30 text-success" :
          mensagem.tipo === "danger" ? "bg-destructive/10 border-destructive/30 text-destructive" :
          "bg-warning/15 border-warning/30 text-warning-foreground"
        }`}>
          {mensagem.txt}
        </div>
      )}

      {simples ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Stat label="Entrou" value={brl(stats.entradas)} icon={ArrowUpRight} tone="success" />
          <Stat label="Saiu" value={brl(stats.saidas)} icon={ArrowDownRight} tone="danger" />
          <Stat label="Sobrou" value={brl(stats.lucroMes)} icon={Wallet} tone={stats.lucroMes >= 0 ? "success" : "danger"} />
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Saldo atual" value={brl(stats.saldo)} icon={Wallet} tone={stats.saldo >= 0 ? "success" : "danger"} />
          <Stat label="Entradas do mês" value={brl(stats.entradas)} icon={ArrowUpRight} tone="success" />
          <Stat label="Saídas do mês" value={brl(stats.saidas)} icon={ArrowDownRight} tone="danger" />
          <Stat label="Lucro do mês" value={brl(stats.lucroMes)} icon={TrendingUp} tone={stats.lucroMes >= 0 ? "success" : "danger"} />
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl p-5">
        <h3 className="font-semibold mb-1">Resumo de hoje</h3>
        <p className="text-muted-foreground text-sm">
          Hoje você faturou <strong className="text-success">{brl(stats.fatHoje)}</strong>, gastou <strong className="text-destructive">{brl(stats.gastoHoje)}</strong>.
          Lucro: <strong className={stats.lucroHoje >= 0 ? "text-success" : "text-destructive"}>{brl(stats.lucroHoje)}</strong>.
        </p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-5">
        <h3 className="font-semibold mb-3">Últimos lançamentos</h3>
        {txs.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">
            Nenhum lançamento ainda. <Link to="/app/lancamentos" className="text-primary font-medium">Adicione o primeiro</Link>.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {txs.slice(0, 6).map((t) => (
              <li key={t.id} className="py-3 flex items-center gap-3">
                <div className={`h-9 w-9 rounded-xl grid place-items-center ${t.tipo === "entrada" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>
                  {t.tipo === "entrada" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{t.categoria}</div>
                  <div className="text-xs text-muted-foreground">{new Date(t.data).toLocaleDateString("pt-BR")}</div>
                </div>
                <div className={`font-semibold ${t.tipo === "entrada" ? "text-success" : "text-destructive"}`}>
                  {t.tipo === "entrada" ? "+" : "-"}{brl(Number(t.valor))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
