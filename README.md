# Grimório da Mesa — D&D 5.5e

Interface leve para mestrar sessões de **D&D 5.5e (2024)** diretamente no **GitHub Pages**, com uma aba exclusiva para o **DM** e uma aba para cada **personagem**, pensada especialmente para rodar liso no **iPad Air 1 (iOS 12 / Safari 12)** sem precisar instalar nada ou configurar backend.

## O que já vem pronto nesta base

- **Aba do DM (`🛡️ DM`)**:
  - **Visão Geral do Grupo**: cartões com PV atual/máximo, barra de vida, botões rápidos de dano/cura (`-5`, `-1`, `+1`, `+5`), CA, Percepção Passiva, Inspiração Heroica e condições.
  - **Rastreador de Combate, Dificuldade & XP 5.5e**: puxar o grupo automaticamente rolando iniciativa, adicionar monstros/NPCs (ou importar do Compêndio Open5e com ND/CR), **cálculo automático de dificuldade 5.5e (Baixo/Moderado/Alto/Mortal) + XP por PJ** e botão **🏆 Dar XP ao Grupo**, além de cronômetros por rodada e modelos de encontro salvos.
  - **Tempo do Mundo, Clima & Relógios de Progresso**: controle dia, hora, clima, região, fase da lua e **Relógios de Progresso** visuais (Ameaça/Oportunidade) sincronizados com os jogadores.
  - **Gerenciador de Loot, Tabelas & Lojas**: monte baús ocultos, gere tesouros rápidos ou abra **Lojas/Mercadores** onde os jogadores compram itens com desconto automático de moedas.
  - **Handouts, Geradores & Notas Privadas**: exiba cartas/imagens na tela de todos os jogadores, gere NPCs/tabernas/ganchos de improviso e mantenha abas de notas 100% locais no aparelho do DM.
  - **Backup JSON**: exportar e importar a campanha inteira (ou fichas individuais) em arquivo `.json`.
- **Escudo do DM (`🛡️ Regras`), Diário (`📘 Diário`) & Compêndio (`📖 Compêndio`)**:
  - Referência rápida 5.5e (condições, ações, CDs, cobertura e preços), diário compartilhado de missões/NPCs, busca na API Open5e e aba **⭐ Meu Homebrew** para salvar e reutilizar suas próprias criações.
  - Alerta automático de **Teste de Concentração** (`CON CD max(10, dano/2)`) ao sofrer dano na ficha.
- **Busca Global (`🔍 Buscar` / `Ctrl+K`), Grupo & Viagem (`⛺ Grupo`) e Tabelas Aleatórias (`🎲 Tabelas`)**:
  - **🔍 Busca Global (`Ctrl+K` / `Cmd+K`)**: pesquise instantaneamente personagens, diário, homebrew, baús, lojas, handouts, relógios, cenas do mapa, notas do DM e modelos de encontro — com filtragem automática de privacidade entre **DM** e **Jogador** e navegação por teclado (`↑`/`↓`/`Enter`).
  - **⛺ Grupo, Marcha, Vigília & Moedas**: painel consolidado com Percepção/Investigação/Intuição Passivas (destacando o maior do grupo), capacidade de carga 5.5e (`FOR × 7,5 kg`), ordem de marcha (Vanguarda/Centro/Retaguarda), ritmo de viagem, fonte de luz, turnos de vigília com rolagem rápida de Percepção e **Divisor Automático de Moedas** (`PL`/`PO`/`PE`/`PP`/`PC`) direto nas fichas.
  - **🎲 Gerador de Tabelas Aleatórias 5.5e**: 8 tabelas prontas em PT-BR (encontros aleatórios de Floresta, Masmorra, Estrada e Urbano com ND/CR, eventos de viagem, bugigangas, críticos/falhas e nomes por espécie 5.5e) + criação de tabelas personalizadas do DM, com envio direto para o **Combate**, **Chat da Mesa** ou **Notas do DM**.
- **Bestiário Custom (`🐉 Bestiário`), Macros Dinâmicos (`⚡ Macros`) e Resumo & Estatísticas (`📊 Resumo`)**:
  - **🐉 Bestiário Custom & Construtor de Monstros 5.5e**: 6 monstros prontos em PT-BR + criação/edição de fichas de monstro com **⚡ Auto-preencher por ND** (`0` a `20`), rolagens em 1 toque (iniciativa, atributos, ataque e dano) e envio direto para o **Combate** (com ND/XP) ou **Mapa Tático** (token colorido).
  - **⚡ Macros Dinâmicos de Rolagem**: atalhos personalizáveis com variáveis dinâmicas do personagem (`@for`, `@des`, `@con`, `@int`, `@sab`, `@car`, `@prof`, `@lvl`, `@dc`, `@satk`), limpeza automática de sinais, suporte a macros multi-etapa com `;` (ex: Ataque + Dano), modo Normal/Vantagem/Desvantagem e exportação/importação JSON.
  - **📊 Resumo da Sessão, Estatísticas de Dados & Crônica Markdown**: análise ao vivo das rolagens (total, críticos `20`, falhas `1`, média do d20, sorte por jogador — ocultando rolagens secretas para jogadores) e gerador de **Crônica em Markdown** pronta para copiar, baixar `.md` ou salvar no Diário, respeitando a privacidade DM vs Jogador.
- **Grimório Offline 5.5e (`📖 Grimório Offline 5.5e`) & Impressão / PDF (`🖨️ Imprimir / PDF`)**:
  - **📖 Grimório Offline 5.5e PT-BR & Upcast**: 44 magias essenciais 5.5e em PT-BR (Truques a 5º Círculo) disponíveis 100% offline, com filtros por círculo/escola/classe/concentração/ritual, calculadora automática de **Upcast** por nível de espaço, botão **➕ Adicionar à Ficha**, **🎲 Rolar** direto na gaveta de dados e **🧠 Concentrar** integrado à ficha.
- **Mapas Prontos (`🗺️ Mapas Prontos`), Guia de Condições (`⚡ Guia Condições`) & Campanhas/Snapshots (`🗂 Campanhas & Snapshots`)**:
  - **🗺️ Biblioteca de Mapas Táticos**: 6 cenas prontas em PT-BR (Emboscada na Estrada, Taverna do Javali Dourado, Cripta dos Ossos, Santuário Subterrâneo, Acampamento Bandido, Ponte do Abismo) com props, armadilhas, névoa e NPCs, mais importação/exportação de cenas em JSON (botão no Mapa, barra do DM).
  - **⚡ Guia de Condições & Exaustão 5.5e**: as 14 condições com regras em PT-BR e cálculo de exaustão (`-2` por nível no d20, `-1,5 m` de deslocamento por nível), com alternância direta na ficha e espelho no rastreador de combate.
  - **🗂 Campanhas & Snapshots**: até 8 slots nomeados salvos no aparelho, com backup automático antes de iniciar campanha nova (aba DM → Backup).
  - **🖨️ Ficha Imprimível / PDF & Folha Resumo do DM**: gere e imprima (ou baixe `.html` no iPad/iOS) fichas completas em layout limpo `@media print` ou a **Folha Resumo do Grupo para o DM** com CA, PV, passivas, idiomas e relógios.
- **Mapa Tático em Tempo Real (`🗺️ Mapa`)**:
  - **Gerador Procedural + Fundo Próprio + Múltiplas Cenas + Zoom (`75%`–`150%`)**: alterne entre cenas (*Masmorra*, *Floresta*, *Taverna*, *Grade Limpa* ou foto própria).
  - **Tokens, Auras, Barras de PV & Controle**: cada jogador importa sua foto circular, move com arrasto ou setas do teclado (`Arrow Keys`) e ajusta aura/luz; tokens exibem **mini barras de PV**, pontos de concentração/condições, e o DM ajusta PV direto pelo inspetor do mapa.
  - **Ferramentas Táticas**: **📍 Pingar local**, **✏️ Desenho livre**, **🔥 Áreas AoE** (Esfera, Cone, Linha, Cubo em metros), **🚪 Props** (portas, baús, fogueiras, armadilhas ocultas, escadas), **📏 Régua**, **🌫️ Névoa de Guerra** e **📺 Modo TV** (`?tv=1`).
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

## Estrutura modular para futuras expansões

```text
├── index.html          # Shell principal e carregamento dos módulos
├── manifest.json       # Suporte PWA / Tela de Início no iPad
├── css/
│   ├── themes.css      # Variáveis dos temas escuro e pergaminho
│   ├── base.css        # Grid responsivo e tipografia (Safari 12 safe)
│   └── components.css  # Componentes de ficha, DM, dados e modais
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
    ├── ui-tables.js    # Gerador de tabelas aleatórias 5.5e e tabelas customizadas
    ├── ui-search.js    # Busca global (Ctrl+K) com controle de privacidade DM/Jogador
    ├── ui-party-hud.js # Painel do grupo (passivas, carga, marcha, vigília e moedas)
    ├── ui-monster-builder.js # Bestiário custom e construtor de fichas de monstro 5.5e
    ├── ui-session-recap.js   # Estatísticas de dados da sessão e exportador Markdown
    ├── ui-macros.js    # Macros dinâmicos de rolagem (@for, @prof, @dc) com JSON
    ├── ui-spellbook.js # Grimório offline 5.5e PT-BR (44 magias) e rolador de upcast
    ├── ui-print.js     # Exportador de ficha imprimível/PDF e folha resumo do DM
    ├── ui-map-presets.js # Biblioteca de mapas táticos prontos e import/export de cenas
    ├── ui-conditions.js  # Guia de condições e exaustão 5.5e
    ├── ui-campaigns.js   # Slots de campanha e snapshots de backup
    ├── ui-loot.js      # Gerenciador de loot do DM e coleta dos jogadores
    ├── ui-shops.js     # Lojas customizadas e compra com moedas
    ├── ui-dm-tools.js  # Modelos de encontro, handouts e geradores
    ├── map-engine.js   # Renderização Canvas 2D, geração procedural e compressão
    ├── ui-map.js       # Aba do Mapa Tático (touch/mouse, pings, desenho, névoa)
    ├── ui-sheet.js     # Ficha do personagem e concentração
    ├── ui-dm.js        # Painel do DM com sub-abas e timers
    └── app.js          # Bootstrap, abas, tema e modal de sala
```
