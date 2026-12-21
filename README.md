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
│   │   ├── og-preview.jpg         # Preview paisagem OpenGraph / Twitter (1200×630)
│   │   └── README.md              # Documentação dos assets ativos
│   └── js/
│       ├── i18n.js                # Dicionário plano PT/EN (window.PORTFOLIO_I18N)
│       └── main.js                # Troca PT/EN via DOM único, cópia de e-mail, PDF/print, tabs, lightbox e scroll-spy
├── index.html                     # Página estática single-DOM (PT padrão, alternável para EN)
└── README.md
```

## Seções / Sections

- **Hero** — posicionamento focado em Engenharia Mecânica (UFPI, Teresina, PI), experiência em supervisão de produção, desenho técnico em CAD e montagem de protótipos, GitHub, e-mail direto, cópia rápida e ação de impressão em PDF.
- **01 Experiência / Experience (`#experiencia`)**:
  - **EXP-01 — Skala Metalúrgica** (`mai–ago/2026 · encerrado`) — estágio de supervisão de produção na linha de portas de rolar automáticas e lista factual de áreas/atividades acompanhadas.
  - **EXP-02 — Desenho técnico em AutoCAD** — `3 trabalhos · 2025` (item compacto).
- **02 Projetos de Engenharia / Engineering Projects (`#projetos`)**:
  - **PRJ-01 — Mini Router CNC Cartesiana para PCBs** — selo de status (`Em fase de montagem e fiação final` + `Fresagem de PCB ainda não realizada.`), descrição curta, modelo CAD no Fusion 360 e foto da estrutura física em bancada lado a lado com Lightbox `<dialog>`, e lista única de componentes em `.tag-list` no rodapé do card.
- **03 Ferramentas & Software de Apoio / Supporting Tools & Software (`#apoio`)** — faixa secundária contendo [`superframe-hub`](https://github.com/eng-jomanoel/superframe-hub) (`Rust · WebView2 · USB HID`, em desenvolvimento) e pipeline local de transcrição (`FFmpeg / Whisper`), com link para os demais repositórios públicos no perfil do GitHub.
- **Ferramentas** — faixa discreta de linha única (`Fusion 360 · AutoCAD · Rust · Python/FFmpeg`).
- **Metadados OpenGraph / Twitter** — `og:image` paisagem (`1200×630`) apontando para `assets/img/og-preview.jpg`.

## Internacionalização (Single-DOM PT/EN)

- O HTML carrega **apenas um nó de texto por elemento** (português por padrão, garantindo renderização imediata sem JavaScript), identificado por `data-i18n-key`, `data-i18n-aria` e `data-i18n-alt`.
- `assets/js/i18n.js` expõe `window.PORTFOLIO_I18N` com chaves planas em notação de ponto para `pt` e `en`.
- `assets/js/main.js` atualiza `textContent`, `aria-label`, `alt`, `<title>`, `<meta name="description">`, metadados OpenGraph e legendas do lightbox, persistindo a preferência em `localStorage` (`jm-portfolio-lang`).

## Fluxo de Trabalho & Deploy

- Alterações são desenvolvidas em branch separada (ex.: `refactor/portfolio-facts-i18n`) e revisadas antes de merge na `main`.
- O workflow `.github/workflows/deploy.yml` publica a raiz do repositório (`.`) no GitHub Pages em pushes na branch `main` (ou via `workflow_dispatch`). Nunca inclua arquivos internos de rascunho ou pendências na raiz do repositório.
