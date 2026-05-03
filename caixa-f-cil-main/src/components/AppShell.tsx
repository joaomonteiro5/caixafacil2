import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/auth/AuthContext";
import {
  LayoutDashboard, ArrowLeftRight, TrendingUp, Users, Receipt,
  Calculator, BarChart3, Settings, LogOut, ShieldCheck, Lock, Menu, X
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, locked: false },
  { to: "/app/lancamentos", label: "Lançamentos", icon: ArrowLeftRight, locked: true },
  { to: "/app/fluxo", label: "Fluxo de caixa", icon: TrendingUp, locked: true },
  { to: "/app/fiados", label: "Fiados", icon: Users, locked: true },
  { to: "/app/contas", label: "Contas a pagar", icon: Receipt, locked: true },
  { to: "/app/preco", label: "Preço inteligente", icon: Calculator, locked: true },
  { to: "/app/relatorios", label: "Relatórios", icon: BarChart3, locked: true },
  { to: "/app/configuracoes", label: "Configurações", icon: Settings, locked: false },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const blocked = profile?.status !== "active";

  const handleLogout = async () => {
    await signOut();
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-64 bg-sidebar border-r border-sidebar-border flex flex-col transition-transform md:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-5 border-b border-sidebar-border flex items-center justify-between">
          <Link to="/app" className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-primary text-primary-foreground grid place-items-center font-bold">C</div>
            <div>
              <div className="font-bold text-sidebar-foreground leading-none">CaixaFácil</div>
              <div className="text-xs text-muted-foreground mt-1">Seu caixa simples</div>
            </div>
          </Link>
          <button className="md:hidden text-sidebar-foreground" onClick={() => setOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {nav.map((n) => {
            const active = loc.pathname === n.to;
            const isLocked = blocked && n.locked;
            return (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent",
                )}
              >
                <n.icon className="h-4 w-4" />
                <span className="flex-1">{n.label}</span>
                {isLocked && <Lock className="h-3.5 w-3.5 opacity-70" />}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition mt-4",
                loc.pathname === "/admin"
                  ? "bg-secondary text-secondary-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent",
              )}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Painel admin</span>
            </Link>
          )}
        </nav>
        <div className="p-3 border-t border-sidebar-border">
          <div className="px-3 py-2 mb-2">
            <div className="text-sm font-medium truncate">{profile?.nome || "Usuário"}</div>
            <div className="text-xs text-muted-foreground truncate">{profile?.email}</div>
            <div className="mt-2">
              {profile?.status === "active" ? (
                <span className="text-xs px-2 py-0.5 rounded-full bg-success/15 text-success">Liberado</span>
              ) : (
                <span className="text-xs px-2 py-0.5 rounded-full bg-warning/15 text-warning-foreground">Pagamento pendente</span>
              )}
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-sidebar-accent">
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex-1 md:ml-64 flex flex-col min-w-0">
        <header className="h-14 border-b border-border flex items-center px-4 md:px-6 bg-card">
          <button className="md:hidden mr-3" onClick={() => setOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>
          <div className="text-sm text-muted-foreground">Bem-vindo de volta, {profile?.nome?.split(" ")[0] || "👋"}</div>
        </header>
        <main className="flex-1 p-4 md:p-6 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
