import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";

const ADMIN_PASSWORD = "joao1407";

export const Route = createFileRoute("/admin-login")({ component: AdminLoginPage });

function AdminLoginPage() {
  const navigate = useNavigate();
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("isAdmin") === "true") {
      navigate({ to: "/admin" });
    }
  }, [navigate]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    if (senha === ADMIN_PASSWORD) {
      localStorage.setItem("isAdmin", "true");
      toast.success("Acesso admin liberado");
      navigate({ to: "/admin" });
    } else {
      toast.error("Senha incorreta");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen grid place-items-center bg-background p-4">
      <div className="w-full max-w-md bg-card rounded-2xl border border-border p-6 md:p-8 shadow-sm">
        <Link to="/" className="flex items-center gap-2 mb-6">
          <div className="h-9 w-9 rounded-xl bg-secondary text-secondary-foreground grid place-items-center">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="font-bold">Acesso administrativo</span>
        </Link>
        <h1 className="text-2xl font-bold">Entrar como admin</h1>
        <p className="text-sm text-muted-foreground mt-1">Área restrita. Informe a senha.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label>Senha</Label>
            <Input
              type="password"
              required
              autoFocus
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? "Entrando..." : "Entrar como admin"}
          </Button>
        </form>
      </div>
    </div>
  );
}
