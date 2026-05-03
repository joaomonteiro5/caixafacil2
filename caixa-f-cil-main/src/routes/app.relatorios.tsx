import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/auth/AuthContext";
import { brl } from "@/lib/format";
import { BlockedNotice } from "@/components/BlockedNotice";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from "recharts";
import { Lightbulb } from "lucide-react";

export const Route = createFileRoute("/app/relatorios")({ component: Relatorios });

type Tx = { tipo: "entrada"|"saida"; valor: number; categoria: string; data: string };

const COLORS = ["#22C55E", "#2563EB", "#EF4444", "#F59E0B", "#06B6D4", "#A855F7", "#EC4899"];

function Relatorios() {
  const { profile } = useAuth();
  const blocked = profile?.status !== "active";
  const [txs, setTxs] = useState<Tx[]>([]);

  useEffect(() => {
    if (blocked) return;
    supabase.from("transacoes").select("*").then(({ data }) => setTxs((data ?? []) as Tx[]));
  }, [blocked]);

  const dadosMes = useMemo(() => {
    const map: Record<string, { mes: string; entradas: number; saidas: number }> = {};
    txs.forEach((t) => {
      const k = t.data.slice(0, 7);
      if (!map[k]) map[k] = { mes: k, entradas: 0, saidas: 0 };
      if (t.tipo === "entrada") map[k].entradas += Number(t.valor);
      else map[k].saidas += Number(t.valor);
    });
    return Object.values(map).sort((a, b) => a.mes.localeCompare(b.mes));
  }, [txs]);

  const porCategoria = useMemo(() => {
    const map: Record<string, number> = {};
    txs.filter((t) => t.tipo === "saida").forEach((t) => {
      map[t.categoria] = (map[t.categoria] || 0) + Number(t.valor);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [txs]);

  const lucros = dadosMes.map((m) => ({ mes: m.mes, lucro: m.entradas - m.saidas }));

  const diagnosticos = useMemo(() => {
    const out: string[] = [];
    if (porCategoria.length) {
      const maior = [...porCategoria].sort((a, b) => b.value - a.value)[0];
      out.push(`Seu maior gasto é com ${maior.name} (${brl(maior.value)}).`);
    }
    if (lucros.length >= 2) {
      const a = lucros[lucros.length - 2].lucro;
      const b = lucros[lucros.length - 1].lucro;
      if (a > 0 && b < a) {
        const pct = Math.round(((a - b) / a) * 100);
        out.push(`Seu lucro caiu ${pct}% em relação ao mês anterior.`);
      }
      if (b < 0) out.push("Você vende, mas não está lucrando neste mês.");
    }
    if (dadosMes.length >= 2) {
      const a = dadosMes[dadosMes.length - 2];
      const b = dadosMes[dadosMes.length - 1];
      const crescE = b.entradas - a.entradas;
      const crescS = b.saidas - a.saidas;
      if (crescS > crescE && crescS > 0) out.push("Suas despesas estão crescendo mais que suas entradas.");
    }
    return out;
  }, [porCategoria, lucros, dadosMes]);

  if (blocked) return <BlockedNotice feature="Relatórios" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Relatórios</h1>
        <p className="text-muted-foreground">Diagnóstico do seu negócio</p>
      </div>

      {diagnosticos.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold flex items-center gap-2 mb-3"><Lightbulb className="h-4 w-4 text-warning-foreground" /> Diagnóstico do negócio</h3>
          <ul className="space-y-2 text-sm">
            {diagnosticos.map((d, i) => <li key={i} className="text-muted-foreground">• {d}</li>)}
          </ul>
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl p-5">
        <h3 className="font-semibold mb-4">Entradas vs Saídas (por mês)</h3>
        <div className="h-64">
          <ResponsiveContainer>
            <BarChart data={dadosMes}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 250)" />
              <XAxis dataKey="mes" /><YAxis />
              <Tooltip formatter={(v: number) => brl(v)} />
              <Legend />
              <Bar dataKey="entradas" fill="#22C55E" name="Entradas" />
              <Bar dataKey="saidas" fill="#EF4444" name="Saídas" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-4">Gastos por categoria</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={porCategoria} dataKey="value" nameKey="name" outerRadius={80} label>
                  {porCategoria.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => brl(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold mb-4">Lucro mensal</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={lucros}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 250)" />
                <XAxis dataKey="mes" /><YAxis />
                <Tooltip formatter={(v: number) => brl(v)} />
                <Line type="monotone" dataKey="lucro" stroke="#2563EB" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
