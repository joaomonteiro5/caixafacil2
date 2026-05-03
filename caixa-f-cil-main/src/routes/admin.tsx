import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ShieldCheck, LogOut } from "lucide-react";

export const Route = createFileRoute("/admin")({ component: Admin });

type Profile = { id: string; nome: string; email: string; role: "user" | "admin"; status: string; created_at: string };

function Admin() {
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(false);
  const [list, setList] = useState<Profile[]>([]);
  const [filter, setFilter] = useState<"todos" | "pendentes" | "liberados">("todos");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem("isAdmin") !== "true") {
      navigate({ to: "/admin-login" });
    } else {
      setAuthorized(true);
    }
  }, [navigate]);

  const load = async () => {
    const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    setList((data ?? []) as Profile[]);
  };
  useEffect(() => { if (authorized) load(); }, [authorized]);

  const setStatus = async (id: string, status: "active" | "pending_payment") => {
    const { error } = await supabase.from("profiles").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Status atualizado");
    load();
  };

  const setRole = async (id: string, role: "user" | "admin") => {
    const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Permissão atualizada");
    load();
  };

  const logoutAdmin = () => {
    localStorage.removeItem("isAdmin");
    toast.success("Sessão admin encerrada");
    navigate({ to: "/admin-login" });
  };

  const visiveis = list.filter((p) =>
    filter === "todos" ? true : filter === "pendentes" ? p.status !== "active" : p.status === "active"
  );

  if (!authorized) return <div className="min-h-screen grid place-items-center text-muted-foreground">Carregando...</div>;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-secondary text-secondary-foreground grid place-items-center"><ShieldCheck className="h-6 w-6" /></div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">Painel admin</h1>
              <p className="text-muted-foreground">Gerenciar usuários, permissões e acesso</p>
            </div>
          </div>
          <Button variant="outline" onClick={logoutAdmin}>
            <LogOut className="h-4 w-4 mr-2" /> Sair admin
          </Button>
        </div>

        <div className="flex gap-2">
          {(["todos", "pendentes", "liberados"] as const).map((f) => (
            <Button key={f} variant={filter === f ? "default" : "outline"} size="sm" onClick={() => setFilter(f)}>
              {f === "todos" ? "Todos" : f === "pendentes" ? "Pendentes" : "Liberados"}
            </Button>
          ))}
        </div>

        <div className="bg-card border border-border rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="p-3">Nome</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3">Cadastro</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="p-3 font-medium">{p.nome}</td>
                  <td className="p-3 text-muted-foreground">{p.email}</td>
                  <td className="p-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${p.role === "admin" ? "bg-secondary/20 text-secondary-foreground" : "bg-muted text-muted-foreground"}`}>
                      {p.role}
                    </span>
                  </td>
                  <td className="p-3">
                    {p.status === "active"
                      ? <span className="text-xs px-2 py-1 rounded-full bg-success/15 text-success">Liberado</span>
                      : <span className="text-xs px-2 py-1 rounded-full bg-warning/15 text-warning-foreground">Pendente</span>}
                  </td>
                  <td className="p-3 text-muted-foreground">{new Date(p.created_at).toLocaleDateString("pt-BR")}</td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    {p.status === "active"
                      ? <Button size="sm" variant="outline" onClick={() => setStatus(p.id, "pending_payment")}>Bloquear</Button>
                      : <Button size="sm" onClick={() => setStatus(p.id, "active")}>Liberar</Button>}
                    {p.role === "admin"
                      ? <Button size="sm" variant="outline" onClick={() => setRole(p.id, "user")}>Tornar user</Button>
                      : <Button size="sm" variant="secondary" onClick={() => setRole(p.id, "admin")}>Tornar admin</Button>}
                  </td>
                </tr>
              ))}
              {visiveis.length === 0 && (
                <tr><td colSpan={6} className="p-12 text-center text-muted-foreground">Nenhum usuário encontrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
