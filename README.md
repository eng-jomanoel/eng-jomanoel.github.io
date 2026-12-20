# eng-jomanoel.github.io

Portfólio estático de engenharia mecânica de **João Manoel Silva Cavalcante** (UFPI), publicado via GitHub Pages com GitHub Actions.

Mechanical engineering static portfolio for **João Manoel Silva Cavalcante** (UFPI), deployed to GitHub Pages via GitHub Actions.

> **Nota / Note:** O aplicativo D&D que anteriormente ocupava este repositório foi migrado integralmente (com histórico Git) para [`eng-jomanoel/dnd`](https://github.com/eng-jomanoel/dnd).

## Estrutura / Structure

```text
.
├── .github/workflows/deploy.yml   # Deploy automático para GitHub Pages
├── .nojekyll                      # Desativa processamento Jekyll
├── assets/
│   ├── css/styles.css             # Tema dark utilitário (Solarized Dark)
│   ├── img/
│   │   ├── profile.jpg            # Foto de perfil no cabeçalho
│   │   ├── banner.svg             # Banner técnico vetorial
│   │   ├── cnc-cad.jpg            # Modelo CAD 3D da Mini Router CNC (Fusion 360)
│   │   ├── cnc-bench.jpg          # Montagem física em bancada da CNC
│   │   └── README.md
│   └── js/main.js                 # Toggle PT/EN e detecção das imagens locais
└── index.html                     # Página estática bilíngue (PT/EN)
```

## Projetos / Projects

- **Mini Router CNC Cartesiana para PCBs** — Fusion 360 + montagem física (com fotos do CAD e da bancada).
- **Protótipo de Trocador de Calor Geotérmico Ar-Solo (UFPI)** — dimensionamento térmico e prototipagem.
- **Sistema Embarcado de Medição de Força G** — aquisição, filtragem e registro de aceleração triaxial.
- **Pipeline de Transcrição (FFmpeg / Whisper)** — CLI automatizada para transcrição local em lote.

## Configuração / Setup

- **GitHub Pages:** no repositório no GitHub, acesse **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**.
