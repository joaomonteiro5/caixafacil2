import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { CHECKOUT_URL } from "@/lib/format";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/app/pagamento")({ component: Pagamento });

function Pagamento() {
  const [enviado, setEnviado] = useState(false);
  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl md:text-3xl font-bold">Liberar acesso</h1>
      <p className="text-muted-foreground mt-1">
        Realize o pagamento e nosso administrador libera seu acesso em seguida.
      </p>

      <div className="mt-6 bg-card border border-border rounded-2xl p-6 space-y-4">
        <a href={CHECKOUT_URL} target="_blank" rel="noreferrer">
          <Button size="lg" className="w-full">
            <ExternalLink className="h-4 w-4 mr-2" /> Realizar pagamento
          </Button>
        </a>
        <Button size="lg" variant="outline" className="w-full" onClick={() => setEnviado(true)}>
          Já realizei o pagamento
        </Button>

        {enviado && (
          <div className="rounded-xl bg-success/10 border border-success/30 p-4 text-success flex gap-3 items-start">
            <CheckCircle2 className="h-5 w-5 mt-0.5" />
            <div className="text-sm">
              Seu pagamento será analisado pelo administrador em breve. Você receberá acesso assim que for liberado.
            </div>
          </div>
        )}

        <Link to="/app" className="block text-center text-sm text-muted-foreground hover:text-foreground">
          Voltar ao dashboard
        </Link>
      </div>
    </div>
  );
}
