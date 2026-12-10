# Grimório da Mesa — D&D 5.5e

Interface leve para mestrar sessões de **D&D 5.5e (2024)** diretamente no **GitHub Pages**, com uma aba exclusiva para o **DM** e uma aba para cada **personagem**, pensada especialmente para rodar liso no **iPad Air 1 (iOS 12 / Safari 12)** sem precisar instalar nada ou configurar backend.

## O que já vem pronto nesta base

- **Aba do Mestre (`🛡️ DM`)**:
  - **Visão Geral do Grupo**: cartões com PV atual/máximo, barra de vida, botões rápidos de dano/cura (`-5`, `-1`, `+1`, `+5`), CA, Percepção Passiva (`Perc.`), Inspiração Heroica e condições.
  - **Rastreador de Combate, Dificuldade & XP 5.5e**: puxar o grupo automaticamente rolando iniciativa, adicionar monstros/NPCs (ou importar do Compêndio Open5e com ND), **cálculo automático de dificuldade 5.5e (Baixo/Moderado/Alto/Mortal) + XP por PJ** e botão **🏆 Dar XP ao Grupo**, além de cronômetros por rodada e modelos de encontro salvos.
  - **Tempo do Mundo, Clima & Relógios de Progresso**: controle dia, hora, clima, região, fase da lua e **Relógios de Progresso** visuais (Ameaça/Oportunidade) sincronizados com os jogadores.
  - **Tesouro & Baús, Tabelas & Lojas**: monte baús ocultos, gere tesouros rápidos ou abra **Lojas & Mercadores** onde os jogadores compram itens com desconto automático de moedas.
  - **Cartas & Imagens, Geradores & Notas Privadas**: exiba cartas/imagens na tela de todos os jogadores, gere NPCs/tabernas/ganchos de improviso e mantenha abas de notas 100% locais no aparelho do Mestre.
  - **Backup JSON**: exportar e importar a campanha inteira (ou fichas individuais) em arquivo `.json`.
- **Referência Rápida 5.5e (`🛡️ Regras`), Diário (`📘 Diário`) & Compêndio (`📖 Compêndio`)**:
  - Referência rápida 5.5e (condições, ações, CDs, cobertura e preços), diário compartilhado de missões/NPCs, busca na API Open5e e aba **⭐ Criações da Mesa** para salvar e reutilizar suas próprias criações.
  - Alerta automático de **Teste de Concentração** (`CON CD max(10, dano/2)`) ao sofrer dano na ficha.
- **Mapa Tático em Tempo Real (`🗺️ Mapa`)**:
  - **Gerador Procedural + Fundo Próprio + Múltiplas Cenas + Zoom (`75%`–`150%`)**: alterne entre cenas (*Masmorra*, *Floresta*, *Taverna*, *Grade Limpa* ou foto própria).
  - **Tokens, Auras, Barras de PV & Controle**: cada jogador importa sua foto circular, move com arrasto ou setas do teclado (`Arrow Keys`) e ajusta aura/luz; tokens exibem **mini barras de PV**, pontos de concentração/condições, e o Mestre ajusta PV direto pelo inspetor do mapa.
  - **Ferramentas Táticas**: **📍 Sinalizar local**, **✏️ Desenho livre**, **🔥 Área de Magia** (Esfera, Cone, Linha, Cubo em metros), **🚪 Objetos** (portas, baús, fogueiras, armadilhas ocultas, escadas), **📏 Régua**, **🌫️ Névoa de Guerra** e **📺 Modo TV** (`?tv=1`).
- **Assistente de Personagem, Level Up, CD de Magia & Mesa de Som (`🔊`)**:
  - **✨ Assistente de Criação 5.5e** (12 classes + Custom, espécies 5.5e, Matriz Padrão ou `4d6kh3`, ou Ficha em Branco), acompanhamento de **XP & Proficiências/Idiomas**, **CD de Magia & Ataque Mágico** automáticos, **⬆️ Subir Nível** guiado, **Descanso Curto** com Dados de Vida (`+ CON`), **🧪 Usar** consumíveis, exportação/importação individual de ficha e **Mesa de Som Web Audio** procedural.
- **Abas dos Jogadores (Fichas 5.5e + Custom/Homebrew)**:
  - Campos livres para classe, subclasse, espécie, antecedente e bônus de proficiência customizado.
  - Atributos, salvaguardas, 18 perícias em PT-BR (com alternância Nenhum / ● Proficiente / ◈ Especialista), Percepção Passiva e Exaustão 5.5e (`-2` por nível).
  - Controle completo de PV, PV temporário, Testes contra a Morte, Condições (padrão 5.5e + custom), Descanso Curto e Descanso Longo.
  - **Ataques & Maestrias de Arma**, **Espaços de Magia (1º ao 9º + Pacto)**, **Habilidades/Magias customizáveis** e **Inventário + Moedas**.
- **Rolador de Dados & Chat com Sussurros (`🎲 Dados`)**:
  - Toque em qualquer atributo, perícia, salvaguarda, iniciativa, ataque ou magia para rolar direto, com suporte a Vantagem/Desvantagem, fórmulas como `2d6+4` ou `4d6kh3`, **Rolagem Secreta (só DM)** e **💬 Chat da Mesa** com **🔒 Sussurros privados** entre jogadores e DM.
- **Tempo Real por Código de Sala (sem servidor próprio)**:
  - O DM cria uma sala e gera um código de 6 caracteres (ou copia o link `?sala=CODIGO`).
  - Os jogadores entram pelo celular/PC e veem atualizações de fichas, iniciativa e rolagens em tempo real via MQTT sobre WebSocket (`WSS`).
- **Temas Taverna Escura / Pergaminho Claro**: botão no topo para alternar a qualquer momento.

## Como hospedar no GitHub Pages

1. Suba todos os arquivos deste repositório para o GitHub.
2. Vá em **Settings → Pages** no repositório.
3. Em **Build and deployment**, escolha **Deploy from a branch**, selecione `main` (ou `master`) e pasta `/ (root)`.
4. Abra o link gerado (`https://seu-usuario.github.io/seu-repo/`) no Safari do seu **iPad Air 1**.
5. *(Opcional no iPad)*: Toque em **Compartilhar → Adicionar à Tela de Início** para usar em tela cheia como aplicativo.

## Arquitetura & Estrutura Modular

Veja [ARQUITETURA.md](ARQUITETURA.md) para o mapeamento completo de todas as funções, APIs públicas, fluxo de uso, privacidade/sync e glossário de nomenclatura PT-BR dos 22 módulos.

```text
├── index.html          # Shell principal e carregamento dos 22 módulos
├── manifest.json       # Suporte PWA / Tela de Início no iPad
├── ARQUITETURA.md      # Guia completo de funções, fluxo, sync e nomenclatura
├── css/
│   ├── themes.css      # Variáveis dos temas escuro e pergaminho
│   ├── base.css        # Grid responsivo e tipografia (Safari 12 safe)
│   └── components.css  # Componentes de ficha, Mestre, dados e modais
├── tests/
│   └── integration-audit.test.js # Auditoria Safari 12.1, assets, sync, XSS e regressões
└── js/
    ├── utils.js        # Utilitários, escape HTML, UTF-8 e localStorage
    ├── dice.js         # Parser e rolador de fórmulas de dados
    ├── state.js        # Modelo de dados D&D 5.5e + persistência local
    ├── mqtt-lite.js    # Cliente MQTT 3.1.1 puro sobre WebSocket
    ├── sync.js         # Protocolo de sala P2P e sanitização do DM
    ├── compendium.js   # Cliente da API Open5e + conversores 5.5e
    ├── soundboard.js   # Sintetizador Web Audio procedural (SFX & ambiência)
    ├── ui-dice.js      # Gaveta de dados e feed da mesa
    ├── ui-compendium.js# Modal de busca Open5e e Meu Homebrew
    ├── ui-reference.js # Escudo do DM e regras rápidas 5.5e
    ├── ui-journal.js   # Diário compartilhado e missões
    ├── ui-sound.js     # Modal da mesa de som e ambiência
    ├── ui-levelup.js   # Assistente de subida de nível e descanso com dados de vida
    ├── ui-char-wizard.js # Assistente 5.5e de criação de personagens
    ├── ui-loot.js      # Gerenciador de loot do DM e coleta dos jogadores
    ├── ui-shops.js     # Lojas customizadas e compra com moedas
    ├── ui-dm-tools.js  # Modelos de encontro, handouts e geradores
    ├── map-engine.js   # Renderização Canvas 2D, geração procedural e compressão
    ├── ui-map.js       # Aba do Mapa Tático (touch/mouse, pings, desenho, névoa)
    ├── ui-sheet.js     # Ficha do personagem e concentração
    ├── ui-dm.js        # Painel do DM com sub-abas e timers
    └── app.js          # Bootstrap, abas, tema e modal de sala
```
