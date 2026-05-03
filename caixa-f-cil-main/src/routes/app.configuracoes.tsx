import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/app/configuracoes")({ component: Config });

function Config() {
  const { profile, refreshProfile } = useAuth();
  const [nome, setNome] = useState(profile?.nome ?? "");
  const [novaSenha, setNovaSenha] = useState("");
  const [dark, setDark] = useState(typeof document !== "undefined" && document.documentElement.classList.contains("dark"));

  const salvar = async () => {
    if (!profile) return;
    const { error } = await supabase.from("profiles").update({ nome }).eq("id", profile.id);
    if (error) return toast.error("Erro ao salvar");
    await refreshProfile();
    toast.success("Dados atualizados");
  };

  const trocarSenha = async () => {
    if (novaSenha.length < 6) return toast.error("Mínimo 6 caracteres");
    const { error } = await supabase.auth.updateUser({ password: novaSenha });
    if (error) return toast.error("Erro ao alterar senha");
    toast.success("Senha alterada"); setNovaSenha("");
  };

  const toggleDark = (v: boolean) => {
    setDark(v);
    document.documentElement.classList.toggle("dark", v);
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Configurações</h1>
        <p className="text-muted-foreground">Sua conta e preferências</p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <h3 className="font-semibold">Perfil</h3>
        <div><Label>Nome</Label><Input value={nome} onChange={(e) => setNome(e.target.value)} /></div>
        <div><Label>Email</Label><Input value={profile?.email ?? ""} disabled /></div>
        <Button onClick={salvar}>Salvar</Button>
      </div>

      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <h3 className="font-semibold">Alterar senha</h3>
        <div><Label>Nova senha</Label><Input type="password" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} /></div>
        <Button onClick={trocarSenha} variant="outline">Alterar senha</Button>
      </div>

      <div className="bg-card border border-border rounded-2xl p-5 flex items-center justify-between">
        <div>
          <div className="font-semibold">Modo escuro</div>
          <div className="text-sm text-muted-foreground">Tema mais confortável à noite</div>
        </div>
        <Switch checked={dark} onCheckedChange={toggleDark} />
      </div>
    </div>
  );
}
