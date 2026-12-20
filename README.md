# eng-jomanoel.github.io

Portfólio estático de engenharia mecânica de **João Manoel Silva Cavalcante** (UFPI, Teresina, PI), publicado via GitHub Pages com GitHub Actions.

Mechanical engineering static portfolio for **João Manoel Silva Cavalcante** (UFPI, Teresina, PI), deployed to GitHub Pages via GitHub Actions.

> **Nota / Note:** O aplicativo D&D que anteriormente ocupava este repositório foi migrado integralmente (com histórico Git) para [`eng-jomanoel/dnd`](https://github.com/eng-jomanoel/dnd).

## Estrutura / Structure

```text
.
├── .github/workflows/deploy.yml   # Deploy automático para GitHub Pages
├── .nojekyll                      # Desativa processamento Jekyll
├── assets/
│   ├── css/styles.css             # Tema Solarized Dark + layouts desktop/mobile + @media print
│   ├── img/
│   │   ├── profile.jpg            # Foto de perfil
│   │   ├── favicon.svg            # Ícone vetorial
│   │   ├── cnc-cad.jpg            # Modelo CAD 3D da Mini Router CNC (Fusion 360)
│   │   ├── cnc-bench.jpg          # Montagem física em bancada da CNC
│   │   └── README.md
│   └── js/main.js                 # PT/EN, filtros, cópia de e-mail, PDF/print, tabs CAD/Bancada, lightbox e scroll-spy
└── index.html                     # Página estática bilíngue (PT/EN)
```

## Seções / Sections

- **00 Sobre / About** — posicionamento objetivo, disponibilidade (estágio/júnior) e ação de impressão em PDF.
- **01–04 Projetos Selecionados / Selected Projects** — com filtro por disciplina (`Todos` · `Mecânica & Térmica` · `Embarcados & Sistemas` · `Automação / CLI`) e fichas técnicas expansíveis (`<details>`):
  - **PRJ-01 — Mini Router CNC Cartesiana para PCBs** — Fusion 360 + montagem física (lightbox com `←`/`→`, contador `1 / 2` e base CAD fosca).
  - **PRJ-02 — Trocador de Calor Geotérmico Ar-Solo (UFPI)** — esquema conceitual SVG, memorial de cálculo e BOM.
  - **PRJ-03 — Sistema Embarcado de Medição de Força G** — diagrama de blocos SVG, aquisição triaxial em C/C++.
  - **PRJ-04 — Pipeline de Transcrição (FFmpeg / Whisper)** — esquema de pipeline CLI offline em Python.
- **05 Código & Repositórios Públicos / Open-Source & Public Repos** — links verificados (`hid-havit-mouse-module`, `superframe-hub`, `Superframeflick-sidebutton-fix`, `cpp_foundations`, `UFPI`, `spotify-cli`).
- **06 Escopo Técnico / Technical Scope** — grade factual em 3 colunas (sem gamificação).

## Interface / Layout

- **Desktop (`>= 960px`):** Workbench com barra lateral fixa à esquerda (`306px`, índice com scroll-spy, metadados, cópia de e-mail e botão **Imprimir / PDF**) e área principal compacta com fotos da CNC visíveis logo no topo.
- **Mobile (`< 960px`):** Barra superior fixa compacta (`52px`), cartão hero com link direto `mailto:`, CTAs `>= 44×44px`, 4 pills de salto rápido e abas `CAD | Bancada`.
- **Impressão / PDF:** Folha de estilo `@media print` preto-no-branco que expande fichas técnicas e exibe URLs dos repositórios.
- **Bilíngue:** Suporte completo `PT | EN` com `?lang=pt|en`, persistência em `localStorage` e atualização de `<html lang>` / `document.title`.

## Configuração / Setup

- **GitHub Pages:** no repositório no GitHub, acesse **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**.
