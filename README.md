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
│   ├── img/                       # Espaço reservado para banner e fotos da CNC
│   │   └── README.md
│   └── js/main.js                 # Toggle PT/EN e fallback das imagens locais
└── index.html                     # Página estática bilíngue (PT/EN)
```

## Projetos / Projects

- **Mini Router CNC Cartesiana para PCBs** — Fusion 360 + montagem física (com slots para CAD e bancada).
- **Protótipo de Trocador de Calor Geotérmico Ar-Solo (UFPI)** — dimensionamento térmico e prototipagem.
- **Sistema Embarcado de Medição de Força G** — aquisição, filtragem e registro de aceleração triaxial.
- **Pipeline de Transcrição (FFmpeg / Whisper)** — CLI automatizada para transcrição local em lote.
- **Demo de Rastreabilidade de Armazém (Skala Metalúrgica)** — link externo para o repositório isolado.

## Configuração / Setup

1. **Imagens locais / Local images:** adicione `banner.jpg`, `cnc-cad.jpg` e `cnc-bench.jpg` em `assets/img/` (veja [`assets/img/README.md`](assets/img/README.md)).
2. **Link Skala Metalúrgica:** confirme ou atualize o slug do repositório isolado no comentário `<!-- TODO -->` em `index.html`.
3. **GitHub Pages:** no repositório no GitHub, acesse **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**.
