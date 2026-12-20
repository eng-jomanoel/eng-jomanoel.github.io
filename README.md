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
│   ├── css/styles.css             # Tema dark utilitário + layouts desktop/mobile distintos
│   ├── img/
│   │   ├── profile.jpg            # Foto de perfil
│   │   ├── favicon.svg            # Ícone vetorial
│   │   ├── banner.svg             # Banner técnico vetorial
│   │   ├── cnc-cad.jpg            # Modelo CAD 3D da Mini Router CNC (Fusion 360)
│   │   ├── cnc-bench.jpg          # Montagem física em bancada da CNC
│   │   └── README.md
│   └── js/main.js                 # PT/EN, cópia de e-mail, tabs CAD/Bancada, lightbox e scroll-spy
└── index.html                     # Página estática bilíngue (PT/EN)
```

## Projetos / Projects

- **PRJ-01 — Mini Router CNC Cartesiana para PCBs** — Fusion 360 + montagem física (com fotos do CAD e da bancada ampliáveis em lightbox).
- **PRJ-02 — Protótipo de Trocador de Calor Geotérmico Ar-Solo (UFPI)** — dimensionamento térmico, memorial de cálculo, BOM e prototipagem.
- **PRJ-03 — Sistema Embarcado de Medição de Força G** — aquisição, filtragem e registro de aceleração triaxial em C/C++.
- **PRJ-04 — Pipeline de Transcrição (FFmpeg / Whisper)** — CLI automatizada em Python para transcrição local offline em lote.

## Interface / Layout

- **Desktop (`>= 960px`):** Workbench com barra lateral fixa à esquerda (`310px`, índice com scroll-spy, metadados e cópia de e-mail) e área técnica principal à direita (banner, PRJ-01 lado a lado, grade de 3 colunas para PRJ-02..04 e escopo técnico em 3 colunas).
- **Mobile (`< 960px`):** Barra superior fixa compacta (`52px`), cartão hero com CTAs de toque (`GitHub` + `Copiar E-mail`), pills horizontais de salto rápido e abas `CAD | Bancada` para a CNC.
- **Bilíngue:** Suporte completo `PT | EN` com `?lang=pt|en`, persistência em `localStorage` e atualização de `document.documentElement.lang`.

## Configuração / Setup

- **GitHub Pages:** no repositório no GitHub, acesse **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**.
