# Painel — Rotina Pessoal

Central pessoal em formato web/PWA para acompanhar rotina, estudos, agenda, dieta e treinos em um único lugar.

## Funcionalidades
- **Visão Geral**: resumo central da rotina diária.
- **Estudos & Metas**: acompanhamento de matérias e objetivos.
- **Agenda**: organização de compromissos e integração opcional com Google Agenda.
- **Dieta & Macros**: controle alimentar diário.
- **Treino & Corpo**: Ficha Semanal Híbrida (Seg–Dom), biblioteca PT-BR (800+ exercícios com RepDB), mapa de fadiga, cronômetro de descanso e Plano Trimestral (12 semanas) opcional.

## Tecnologias
- HTML5, CSS3 (css/clean_hud.css), Tailwind CSS e JavaScript (Vanilla)
- Persistência local via localStorage e backup em JSON
- PWA (manifest.json, sw.js e icons/icon.svg)

## Créditos e Bases de Dados
- **[gugeldev/exercicios-bd-ptbr](https://github.com/gugeldev/exercicios-bd-ptbr)** — base de dados de exercícios em português (PT-BR).
- **[RepDB](https://github.com/yuhonas/free-exercise-db)** (servido via jsDelivr) — imagens e ilustrações de execução dos exercícios.

## Como rodar localmente
Abra a pasta no VS Code e clique em **Go Live** (Live Server) ou rode python -m http.server 5500.
