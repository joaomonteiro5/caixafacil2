import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, BarChart3, Calculator, ShieldCheck, TrendingUp, Users, Wallet } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Feature({ icon: Icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <div className="bg-card rounded-2xl p-6 border border-border">
      <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary grid place-items-center mb-4">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-semibold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-primary text-primary-foreground grid place-items-center font-bold">C</div>
            <span className="font-bold">CaixaFácil</span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/login"><Button variant="ghost">Entrar</Button></Link>
            <Link to="/cadastro"><Button>Criar conta</Button></Link>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 py-16 md:py-24 text-center">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs font-medium mb-6">
          <ShieldCheck className="h-3.5 w-3.5" /> Para pequenos negócios
        </span>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-3xl mx-auto">
          Seu caixa <span className="text-primary">simples</span>, seu lucro <span className="text-secondary">claro</span>.
        </h1>
        <p className="mt-5 text-lg text-muted-foreground max-w-2xl mx-auto">
          Controle entradas, saídas, fiado e contas sem entender de finanças. O CaixaFácil mostra onde você ganha e onde está perdendo dinheiro.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to="/cadastro"><Button size="lg" className="gap-2">Começar agora <ArrowRight className="h-4 w-4" /></Button></Link>
          <Link to="/login"><Button size="lg" variant="outline">Já tenho conta</Button></Link>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 pb-20 grid md:grid-cols-3 gap-4">
        <Feature icon={Wallet} title="Entradas e saídas" desc="Lance vendas e despesas em segundos. Categorias prontas para seu negócio." />
        <Feature icon={Users} title="Fiado inteligente" desc="Saiba quem deve, há quanto tempo, e cobre direto pelo WhatsApp." />
        <Feature icon={Calculator} title="Preço inteligente" desc="Descubra o preço justo do seu produto ou serviço — sem chutar." />
        <Feature icon={TrendingUp} title="Fluxo de caixa" desc="Veja o que entra e o que sai nos próximos dias e evite ficar sem dinheiro." />
        <Feature icon={BarChart3} title="Diagnóstico do negócio" desc="Mensagens claras: onde você está perdendo, onde está lucrando." />
        <Feature icon={ShieldCheck} title="Seus dados, seguros" desc="Cada usuário só vê seus próprios dados. Backup automático na nuvem." />
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} CaixaFácil — Feito para o pequeno empreendedor brasileiro.
      </footer>
    </div>
  );
}
