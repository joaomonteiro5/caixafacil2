export const brl = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n || 0);

export const fmtDate = (d: string | Date) =>
  new Intl.DateTimeFormat("pt-BR").format(new Date(d));

export const daysBetween = (a: string | Date, b: string | Date = new Date()) =>
  Math.floor((new Date(b).getTime() - new Date(a).getTime()) / 86400000);

export const CATEGORIAS = [
  "Vendas", "Serviços", "Aluguel", "Salário", "Fornecedores",
  "Transporte", "Internet", "Energia", "Água", "Outros",
];

export const CHECKOUT_URL = "https://go.perfectpay.com.br/PPU38CQBCAK";
