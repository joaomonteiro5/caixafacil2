import { Lock } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function BlockedNotice({ feature }: { feature: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card p-8 md:p-12 text-center">
      <div className="mx-auto h-14 w-14 rounded-2xl bg-warning/15 grid place-items-center text-warning-foreground mb-4">
        <Lock className="h-6 w-6" />
      </div>
      <h2 className="text-xl font-bold mb-2">{feature} está bloqueado</h2>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto">
        Para liberar todas as funcionalidades do CaixaFácil, finalize seu pagamento. Seu acesso é liberado pelo administrador após a confirmação.
      </p>
      <Link to="/app/pagamento">
        <Button size="lg">Realizar pagamento</Button>
      </Link>
    </div>
  );
}
