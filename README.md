# eng-jomanoel.github.io

Portfólio estático de Engenharia Mecânica de **João Manoel Silva Cavalcante** (UFPI, Teresina, PI), publicado via GitHub Pages com GitHub Actions.

Static Mechanical Engineering portfolio for **João Manoel Silva Cavalcante** (UFPI, Teresina, PI), deployed to GitHub Pages via GitHub Actions.

> **Nota / Note:** O aplicativo D&D que anteriormente ocupava este repositório foi migrado integralmente (com histórico Git) para [`eng-jomanoel/dnd`](https://github.com/eng-jomanoel/dnd).

## Estrutura / Structure

```text
.
├── .github/workflows/deploy.yml   # Deploy automático para GitHub Pages
├── .nojekyll                      # Desativa processamento Jekyll
├── assets/
│   ├── css/
│   │   ├── styles.css             # Sistema visual Matte Obsidian / Graphite e layout desktop
│   │   └── responsive.css         # Breakpoints mobile, prefers-reduced-motion e @media print
│   ├── img/
│   │   ├── profile.jpg            # Retrato de perfil (720×713)
│   │   ├── favicon.svg            # Ícone vetorial minimalista (64×64)
│   │   ├── cnc-cad.jpg            # Modelo CAD 3D da Mini Router CNC (Fusion 360)
│   │   ├── cnc-bench.jpg          # Montagem física em bancada da CNC
│   │   └── README.md              # Documentação dos assets ativos
│   └── js/
│       └── main.js                # PT/EN, filtros, cópia de e-mail, PDF/print, tabs, lightbox e scroll-spy
├── index.html                     # Página estática bilíngue (PT/EN)
└── README.md
```

## Seções / Sections

- **Hero** — posicionamento objetivo (UFPI, Teresina, PI), disponibilidade para estágio ou posição júnior, GitHub, e-mail direto, cópia rápida e ação de impressão em PDF.
- **01–03 Projetos Selecionados / Selected Projects** — com filtro por disciplina (`Todos` · `Hardware & Embarcados` · `Software & CLI`):
  - **PRJ-01 — Mini Router CNC Cartesiana para PCBs** — modelo CAD no Fusion 360 e montagem física em bancada lado a lado (lightbox `<dialog>` com `←`/`→`, contador `1 / 2`, placa CAD `#e8edf3` com `mix-blend-mode: multiply` e detalhamento técnico em 3 colunas sempre visível).
  - **PRJ-02 — Sistema Embarcado de Medição de Força G** — aquisição e filtragem triaxial em C/C++ com objetivo, execução e entregável.
  - **PRJ-03 — Pipeline de Transcrição (FFmpeg / Whisper)** — CLI offline em Python com objetivo, execução e entregável.
- **04 Código Ativo / Active Code** — destaque exclusivo para o repositório atualmente ativo ([`superframe-hub`](https://github.com/eng-jomanoel/superframe-hub), Rust · USB HID), com nota e link para os demais estudos arquivados no GitHub.
- **05 Escopo Técnico / Technical Scope** — grade factual em 3 colunas (Projeto Mecânico & CAD/CAM, Embarcados & Instrumentação, Software & Automação).

## Interface / Layout

- **Editorial Matte Obsidian / Graphite:** fundo `#090b0f`, superfícies `#11151c`, acento azul cobalto `#3b82f6` e tipografia `Space Grotesk`, `Inter` e `JetBrains Mono`.
- **Desktop (`>= 960px`):** barra superior fixa fosca (`56px`), hero assimétrico em 12 colunas (`8 / 4`), estágio duplo para as fotos da CNC e grades equilibradas (`max-width: 1160px`).
- **Mobile (`< 960px`):** barra superior compacta (`52px`), CTAs e alvos de toque `>= 44×44px`, 4 pills de salto rápido (`CNC`, `Projetos`, `Código`, `Escopo`) e abas `CAD | Bancada`.
- **Impressão / PDF:** folha de estilo `@media print` preto-no-branco para exportação em 1–2 páginas com URLs completas.
- **Bilíngue:** alternância `PT | EN` persistida em `localStorage` (`jm-portfolio-lang`), atualizando `<html lang>` e `document.title`.

## Configuração / Setup

- **GitHub Pages:** no repositório no GitHub, acesse **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**.
