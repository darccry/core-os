(function () {
  var key = "painel_financas_v1";
  var atual = localStorage.getItem(key);
  if (atual && atual !== "[]") return;
  var demo = [
    { id: "d01", data: "2026-10-05", descricao: "Bolsa / Renda mensal", categoria: "Outros", tipo: "receita", valor: 1500.00 },
    { id: "d02", data: "2026-10-18", descricao: "Freela identidade visual", categoria: "Outros", tipo: "receita", valor: 650.00 },
    { id: "d03", data: "2026-10-06", descricao: "Ônibus Caraúbas–Mossoró", categoria: "Transporte", tipo: "despesa", valor: 260.00 },
    { id: "d04", data: "2026-10-08", descricao: "Supermercado do mês", categoria: "Alimentação", tipo: "despesa", valor: 420.50 },
    { id: "d05", data: "2026-10-10", descricao: "Internet + Celular", categoria: "Essenciais", tipo: "despesa", valor: 149.90 },
    { id: "d06", data: "2026-10-12", descricao: "Academia + Creatina", categoria: "Saúde/Treino", tipo: "despesa", valor: 185.00 },
    { id: "d07", data: "2026-10-15", descricao: "Livros e xerox faculdade", categoria: "Estudos", tipo: "despesa", valor: 95.00 },
    { id: "d08", data: "2026-10-22", descricao: "Lanche fim de semana", categoria: "Lazer", tipo: "despesa", valor: 88.00 },
    { id: "d09", data: "2026-10-28", descricao: "Reserva de emergência", categoria: "Investimentos", tipo: "despesa", valor: 400.00 },
    { id: "d10", data: "2026-11-05", descricao: "Bolsa / Renda mensal", categoria: "Outros", tipo: "receita", valor: 1500.00 },
    { id: "d11", data: "2026-11-20", descricao: "Manutenção de PC (freela)", categoria: "Outros", tipo: "receita", valor: 380.00 },
    { id: "d12", data: "2026-11-04", descricao: "Combustível / Transporte", categoria: "Transporte", tipo: "despesa", valor: 290.00 },
    { id: "d13", data: "2026-11-07", descricao: "Supermercado + marmitas", categoria: "Alimentação", tipo: "despesa", valor: 465.20 },
    { id: "d14", data: "2026-11-10", descricao: "Internet + Celular", categoria: "Essenciais", tipo: "despesa", valor: 149.90 },
    { id: "d15", data: "2026-11-11", descricao: "Academia", categoria: "Saúde/Treino", tipo: "despesa", valor: 110.00 },
    { id: "d16", data: "2026-11-16", descricao: "Assinatura plataforma estudos", categoria: "Estudos", tipo: "despesa", valor: 89.90 },
    { id: "d17", data: "2026-11-23", descricao: "Saída / Pizzaria", categoria: "Lazer", tipo: "despesa", valor: 120.00 },
    { id: "d18", data: "2026-11-28", descricao: "Reserva de emergência", categoria: "Investimentos", tipo: "despesa", valor: 350.00 },
    { id: "d19", data: "2026-12-05", descricao: "Estágio + Renda mensal", categoria: "Outros", tipo: "receita", valor: 1650.00 },
    { id: "d20", data: "2026-12-14", descricao: "Freela vídeo drone", categoria: "Outros", tipo: "receita", valor: 750.00 },
    { id: "d21", data: "2026-12-03", descricao: "Transporte intermunicipal", categoria: "Transporte", tipo: "despesa", valor: 280.00 },
    { id: "d22", data: "2026-12-06", descricao: "Supermercado + Café em grãos", categoria: "Alimentação", tipo: "despesa", valor: 498.40 },
    { id: "d23", data: "2026-12-10", descricao: "Internet + Celular", categoria: "Essenciais", tipo: "despesa", valor: 149.90 },
    { id: "d24", data: "2026-12-11", descricao: "Academia + Whey Protein", categoria: "Saúde/Treino", tipo: "despesa", valor: 249.00 },
    { id: "d25", data: "2026-12-15", descricao: "Material / Impressões", categoria: "Estudos", tipo: "despesa", valor: 64.50 },
    { id: "d26", data: "2026-12-19", descricao: "Churrasco fim de semana", categoria: "Lazer", tipo: "despesa", valor: 145.00 },
    { id: "d27", data: "2026-12-22", descricao: "Reserva de emergência", categoria: "Investimentos", tipo: "despesa", valor: 500.00 }
  ];
  localStorage.setItem(key, JSON.stringify(demo));
})();