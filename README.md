# eng-jomanoel.github.io

Portfólio estático de Engenharia Mecânica de **João Manoel Silva Cavalcante** (UFPI, Teresina, PI), publicado via GitHub Pages com GitHub Actions.

Static Mechanical Engineering portfolio for **João Manoel Silva Cavalcante** (UFPI, Teresina, PI), deployed to GitHub Pages via GitHub Actions.

> **Nota / Note:** O aplicativo D&D que anteriormente ocupava este repositório foi migrado para [`eng-jomanoel/dnd`](https://github.com/eng-jomanoel/dnd).

## Estrutura / Structure

```text
.
├── .github/workflows/deploy.yml   # Deploy automático para GitHub Pages (branch main)
├── .nojekyll                      # Desativa processamento Jekyll
├── assets/
│   ├── css/
│   │   ├── styles.css             # Sistema visual Matte Obsidian / Graphite e layout desktop
│   │   └── responsive.css         # Breakpoints mobile, prefers-reduced-motion e @media print
│   ├── img/
│   │   ├── profile.jpg            # Retrato de perfil (720×713)
│   │   ├── favicon.svg            # Ícone vetorial minimalista (64×64)
│   │   ├── cnc-cad.jpg            # Modelo CAD 3D da Mini Router CNC (Fusion 360)
│   │   ├── cnc-bench.jpg          # Estrutura física em bancada da CNC
│   │   └── README.md              # Documentação dos assets ativos
│   └── js/
│       ├── i18n.js                # Dicionário plano PT/EN (window.PORTFOLIO_I18N)
│       └── main.js                # Troca PT/EN via DOM único, cópia de e-mail, PDF/print, tabs, lightbox e scroll-spy
├── index.html                     # Página estática single-DOM (PT padrão, alternável para EN)
└── README.md
```

## Seções / Sections

- **Hero** — posicionamento focado em Engenharia Mecânica (UFPI, Teresina, PI), disponibilidade para estágio ou posição júnior, GitHub, e-mail direto, cópia rápida e ação de impressão em PDF.
- **01 Experiência / Experience (`#experiencia`)**:
  - **EXP-01 — Skala Metalúrgica** (`mai–ago/2026 · encerrado`) — estágio de supervisão de produção na linha de portas de rolar automáticas e lista factual de áreas/atividades acompanhadas.
  - **EXP-02 — AutoCAD** (`2025`) — 3 trabalhos pontuais de desenho técnico (não constitui atuação freelance ativa).
- **02 Projetos de Engenharia / Engineering Projects (`#projetos`)**:
  - **PRJ-01 — Mini Router CNC Cartesiana para PCBs** — modelo CAD no Fusion 360 e foto da estrutura física em bancada lado a lado (`perfis 2020`, `guias 10 mm / LM10UU`, `fusos TR8`, `NEMA 17`, `mancais e suportes em PETG`), explicitamente **em fase de montagem e fiação final**, com lightbox `<dialog>`.
  - **PRJ-02 — Trocador de Calor Geotérmico Ar-Solo (`2 m³`)** — **modelo em desenvolvimento**, apresentando exclusivamente 3 equações padrão de livro-texto em variáveis simbólicas, sem valores calculados, simulados ou experimentais.
  - **PRJ-03 — Sistema Embarcado de Medição de Força G** — registro sem código/repositório público acessível, com sensor, taxa de amostragem, algoritmo de filtro e código explicitamente marcados como **não verificados**.
- **03 Ferramentas & Software de Apoio / Supporting Tools & Software (`#apoio`)** — faixa secundária contendo [`superframe-hub`](https://github.com/eng-jomanoel/superframe-hub) (`Rust · WebView2 · USB HID`, em desenvolvimento) e pipeline local de transcrição (`FFmpeg / Whisper`, sem repositório público), com link para os demais repositórios públicos no perfil do GitHub.
- **04 Escopo Técnico / Technical Scope (`#escopo`)** — grade factual em 3 colunas (Produção & Processos Industriais, Projeto Mecânico & Prototipagem, Apoio Técnico & Ferramentas).

## Internacionalização (Single-DOM PT/EN)

- O HTML carrega **apenas um nó de texto por elemento** (português por padrão, garantindo renderização imediata sem JavaScript), identificado por `data-i18n-key`, `data-i18n-aria` e `data-i18n-alt`.
- `assets/js/i18n.js` expõe `window.PORTFOLIO_I18N` com chaves planas em notação de ponto para `pt` e `en`.
- `assets/js/main.js` atualiza `textContent`, `aria-label`, `alt`, `<title>`, `<meta name="description">`, metadados OpenGraph e legendas do lightbox, persistindo a preferência em `localStorage` (`jm-portfolio-lang`).

## Fluxo de Trabalho & Deploy

- Alterações são desenvolvidas em branch separada (ex.: `refactor/portfolio-facts-i18n`) e revisadas antes de merge na `main`.
- O workflow `.github/workflows/deploy.yml` publica a raiz do repositório (`.`) no GitHub Pages em pushes na branch `main` (ou via `workflow_dispatch`). Nunca inclua arquivos internos de rascunho ou pendências na raiz do repositório.
