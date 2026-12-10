# Arquitetura & Guia de Funções — Grimório da Mesa (D&D 5.5e)

Documentação de referência completa do núcleo enxuto de **22 arquivos JavaScript** e **3 folhas CSS** do **Grimório da Mesa**, projetado para rodar 100% estático no **GitHub Pages** e fluido no **iPad Air 1 (iOS 12 / Safari 12.1)**.

---

## 1. Visão Geral & Ordem de Carregamento

O aplicativo não usa bundler, frameworks nem módulos ES (`import`/`export`), garantindo abertura instantânea no Safari 12.1. Todos os módulos compartilham o namespace global `window.DND` via IIFE (`'use strict'`, ES2017 puro).

### Camada de Shell & Estilos
- **`index.html`** — Casca principal: cabeçalho enxuto com 7 controles (`Regras`, `Diário`, `Compêndio`, `Som`, `Sala Online`, `Tema`, `Dados`), barra de abas (`#tab-bar`), área principal (`#app-main`), gaveta lateral de dados/chat (`#dice-drawer`) e 5 raízes de sobreposição (`#modal-root`, `#compendium-root`, `#extra-modal-root`, `#handout-root`, `#toast-root`).
- **`manifest.json`** — Metadados PWA para "Adicionar à Tela de Início" no iPad (`theme_color: #1E1B18`).
- **`css/themes.css`** — Tokens de cor dos temas **Taverna Escura** (`dark`) e **Pergaminho Claro** (`light`).
- **`css/base.css`** — Reset, tipografia, formulários anti-zoom iOS (`font-size: 16px`), `input[type="range"]`, botões, cards, badges e grades CSS (`grid-gap`, sem `flex gap`).
- **`css/components.css`** — Cabeçalho responsivo (labels visíveis em `1024px`, ícones compactos em `<= 820px`), abas, ficha, painel do Mestre, gaveta de dados/chat, mapa tático (`touch-action: pinch-zoom`) e modais.

### Ordem Crítica dos 22 Scripts em `index.html`
```text
Base & Engine:    utils.js → dice.js → state.js → mqtt-lite.js → sync.js → compendium.js → soundboard.js
Modais & Gaveta:  ui-dice.js → ui-compendium.js → ui-reference.js → ui-journal.js → ui-sound.js → ui-levelup.js → ui-char-wizard.js
Ferramentas DM:   ui-loot.js → ui-shops.js → ui-dm-tools.js
Mapa & Telas:     map-engine.js → ui-map.js → ui-sheet.js → ui-dm.js
Bootstrap:        app.js (sempre por último)
```

---

## 2. Mapa Completo dos 22 Módulos JS

### A. Núcleo, Dados, Estado & Sincronização

| Arquivo | Por que existe | Principais funções / API pública (`window.DND.*`) | Quem chama / Como é usada | Sync & Privacidade |
| :--- | :--- | :--- | :--- | :--- |
| **`js/utils.js`** | Primitivas sem dependências (UTF-8, storage seguro, escape XSS, debounce, clipboard iOS 12). | `DND.utils`: `uid`, `deepClone`, `escapeHtml`, `toInt`, `clampNum`, `mod`, `formatMod`, `profBonus`, `debounce`, `copyText`, `showToast`, `formatTime`, `utf8Encode`, `utf8Decode`, `lsGet`, `lsSet` | Usado por todos os demais 21 módulos. | 100% local; `escapeHtml` protege toda renderização HTML. |
| **`js/dice.js`** | Parser e rolador de expressões D&D (`1d20+5`, `4d6kh3`, `2d20kl1`, `5-5`) com detecção de crítico (`20`) e falha (`1`). | `DND.dice`: `rollFormula(formula, opts)` | Chamado por `ui-dice`, `ui-sheet`, `ui-dm`, `ui-char-wizard`, `ui-levelup`. | Puro/stateless (não persiste nem envia rede). |
| **`js/state.js`** | Fonte única da verdade (regras 5.5e, fichas, combate, cenas do mapa, baús, lojas, relógios, tempo, notas do Mestre, persistência JSON e pub/sub). | `DND.state`: constantes (`ABILITIES`, `SKILLS`, `CONDITIONS_55E`, `XP_THRESHOLDS`, `CR_TO_XP`), fábricas/normalizadores (`createDefault*`, `normalize*`), cálculos 5.5e (`getProfBonus`, `getSaveTotal`, `getSkillTotal`, `getInitiativeTotal`, `getPassivePerception`, `crToXp`, `calculateEncounterDifficulty`, `getSpellSaveDc`, `getSpellAttackBonus`, `getConcentrationDc`), inventário/moedas (`deductCoinsFromCharacter`, `addCoinsToCharacter`, `addItemToCharacterInventory`), persistência (`load`, `save`, `saveDmNotes`, `exportJson`, `importJson`, `exportCharacterJson`, `importCharacterJson`, `resetToExamples`), eventos (`on`, `emit`). | Lido e mutado por toda a UI e por `sync.js`. | `dnd55_mesa_state_v1` guarda estado da mesa; `dnd55_dm_notes_v1` fica **100% local no aparelho do Mestre**. |
| **`js/mqtt-lite.js`** | Cliente MQTT 3.1.1 mínimo sobre WebSocket (`WSS`) para conectar dispositivos sem backend próprio, com keepalive `PINGRESP`. | `DND.MqttLite`: `DEFAULT_BROKERS`, `MqttClient` | Instanciado exclusivamente por `js/sync.js` (e lista de brokers lida em `app.js`). | Camada de transporte WSS; reconecta automaticamente em queda de Wi-Fi. |
| **`js/sync.js`** | Protocolo P2P da sala (`?sala=CODIGO`), sanitização estrita do que vai para jogadores e relay de ações autorizadas pelo Mestre. | `DND.sync`: sala (`createRoom`, `joinRoom`, `connectRoom`, `leaveRoom`, `switchBroker`, `sendPresence`, `broadcastFullSync`, `getStatusInfo`, `cleanRoomCode`), sanitizadores (`buildSanitizedCombat`, `buildSanitizedLoot`, `buildSanitizedShops`, `buildSanitizedHandouts`, `buildSanitizedMap`, `buildSanitizedWorldTime`, `buildSanitizedClocks`, `buildPublicChatLog`), publicadores (`publishCharacter*`, `publishCombatUpdate`, `publishLoot*`, `publishShop*`, `publishHandout*`, `publishJournalSync`, `publishHomebrewSync`, `publishMap*`, `publishDiceRoll`, `publishWorldUpdate`, `publishClocksUpdate`, `publishChatMessage`). | Chamado por `app.js`, `ui-dm`, `ui-sheet`, `ui-map`, `ui-dice`, `ui-loot`, `ui-shops`, `ui-dm-tools`, `ui-journal`, `ui-compendium`, `ui-levelup`, `ui-char-wizard`. | **Barreira de privacidade**: omite notas do Mestre, monstros/tokens/props/relógios/baús/lojas/cartas ocultos, notas de relógios, rolagens secretas e PV exato de inimigos (`showHpToPlayers === false`); sincroniza histórico público do chat (`chat_history`) bidirecionalmente para reconexões. |
| **`js/compendium.js`** | Cliente da API Open5e com tradução rápida PT→EN, timeout de 12s e conversores para o formato 5.5e da ficha/combate/baú. | `DND.compendium`: `CATEGORIES`, `QUICK_EXAMPLES`, `search`, `toCombatEntry`, `toCharacterSpell`, `toInventoryItem`, `toLootItem`, `toCharacterAttack` | Chamado por `js/ui-compendium.js`. | Somente leitura HTTP (Open5e); criações próprias ficam em `state.data.homebrew`. |
| **`js/soundboard.js`** | Sintetizador Web Audio procedural (SFX de dados/crítico/dano/cura/turno + ambiências contínuas sem baixar MP3s). | `DND.sound`: `playSfx`, `playAuto`, `toggleAmbient`, `isAmbientActive`, `stopAllAmbients`, `setVolume`, `getVolume`, `isSoundEnabled`, `setSoundEnabled` | Chamado por `ui-sound`, `ui-dice`, `ui-sheet`, `ui-dm`, `ui-map`. | 100% local (volume e mudo persistidos em `localStorage`). |
| **`js/app.js`** | Bootstrap, tema claro/escuro, navegação por abas, link `?sala=` e `?tv=1`, modal de Sala Online e atalho global `Escape`. | `DND.app`: `init`, `addNewCharacter`, `createBlankCharacter`, `openRoomModal` | Auto-inicializa no `DOMContentLoaded`; chamado por `ui-dm` (`addNewCharacter`) e `ui-char-wizard` (`createBlankCharacter`). | Escuta `state.on('change')` e `sync_status` para manter abas e visão principal sincronizados sem interromper digitação ou arrasto no mapa. |

---

### B. Modais Globais & Gaveta Lateral

| Arquivo | Por que existe | Principais funções / API pública | Quem chama / Como é usada | Sync & Privacidade |
| :--- | :--- | :--- | :--- | :--- |
| **`js/ui-dice.js`** | Gaveta lateral retrátil (`🎲 Dados`) com rolagem rápida (Normal/Vantagem/Desvantagem), rolagem secreta e **Chat da Mesa** com sussurros privados, histórico cronológico e notificações clicáveis de não lidas. | `DND.uiDice`: `bindEvents`, `toggleDrawer`, `openChat`, `quickRoll` | `app.js` abre/fecha gaveta; `ui-sheet`, `ui-dm`, `ui-levelup` chamam `quickRoll`. | Rolagens secretas ficam restritas ao Mestre; sussurros (`target`) visíveis apenas ao remetente e destinatário; último lido salvo em `dnd55_chat_last_read_v1`. |
| **`js/ui-compendium.js`** | Modal de busca na API Open5e + aba **⭐ Criações da Mesa** para salvar e importar monstros, magias, armas e itens com 1 toque. | `DND.uiCompendium`: `open`, `close`, `bindEvents` | Botão `Compêndio` no topo (`app.js`), `Buscar Monstro (API)` no Combate (`ui-dm`) e `Buscar Magia/Item` na ficha (`ui-sheet`). | Aba `Criações da Mesa` sincroniza via `publishHomebrewSync()`. |
| **`js/ui-reference.js`** | Modal **Referência Rápida 5.5e** (condições, ações de combate, CDs, cobertura, exaustão, descansos e preços). | `DND.uiReference`: `open`, `close`, `bindEvents` | Botão `Regras` no cabeçalho (`app.js`). | 100% estático/local (consulta rápida na mesa). |
| **`js/ui-journal.js`** | Modal **Diário da Mesa** compartilhado para missões, NPCs, locais e anotações de sessão. | `DND.uiJournal`: `open`, `close`, `bindEvents` | Botão `Diário` no cabeçalho (`app.js`). | Compartilhado entre Mestre e jogadores via `publishJournalSync()`. |
| **`js/ui-sound.js`** | Modal da **Mesa de Som & Ambiência** com controle de volume ao vivo, mudo e botões de SFX/ambiências. | `DND.uiSound`: `open`, `close`, `bindEvents` | Botão `🔊` no cabeçalho (`app.js`). | 100% local no aparelho. |
| **`js/ui-levelup.js`** | Modais guiados de **Subir Nível** (com aumento de atributo/talento e PV retroativo de CON) e **Descanso Curto** (gasto de Dados de Vida + CON). | `DND.uiLevelUp`: `openLevelUp`, `openShortRest`, `close`, `bindEvents` | Botões `Subir Nível` e `Descanso Curto` em `js/ui-sheet.js`. | Atualiza ficha local e envia `publishCharacterUpdate()` + `quickRoll` se rolar dado. |
| **`js/ui-char-wizard.js`** | Assistente 5.5e de criação de personagem (12 classes + Personalizado, espécies, Matriz Padrão ou `4d6kh3`, ou ficha em branco). | `DND.uiCharWizard`: `open`, `close`, `bindEvents` | Chamado por `app.js` ao clicar em `+ Personagem`. | Publica novo personagem via `publishCharacterAdd()`. |

---

### C. Ferramentas do Mestre, Mapa Tático & Ficha do Personagem

| Arquivo | Por que existe | Principais funções / API pública | Quem chama / Como é usada | Sync & Privacidade |
| :--- | :--- | :--- | :--- | :--- |
| **`js/ui-loot.js`** | Sub-aba **Tesouro & Baús** do Mestre + banner de coleta nas fichas dos jogadores + rolagem rápida de tabelas de saque. | `DND.uiLoot`: `renderDmLootSection`, `renderPlayerLootBanner`, `handleDmLootClick`, `handleDmLootInput`, `handlePlayerClaimClick` | Renderizado por `ui-dm.js` (Mestre) e `ui-sheet.js` (Jogadores). | Baús ocultos nunca saem do aparelho do Mestre; jogadores só veem baús revelados e coletam via `publishLootClaim()`. |
| **`js/ui-shops.js`** | Sub-aba **Lojas & Mercadores** do Mestre + vitrine de compra nas fichas com desconto automático de moedas. | `DND.uiShops`: `renderDmShopsSection`, `renderPlayerShopBanner`, `handleDmShopClick`, `handleDmShopInput`, `handlePlayerBuyClick` | Renderizado por `ui-dm.js` (Mestre) e `ui-sheet.js` (Jogadores). | Lojas fechadas ficam ocultas; compras descontam moedas e enviam `publishShopBuy()`. |
| **`js/ui-dm-tools.js`** | Sub-abas **Tempo & Relógios**, **Modelos de Encontro**, **Cartas & Imagens** (com popup em tela cheia) e **Geradores de Improviso**. | `DND.uiDmTools`: `renderEncounterPresetsSection`, `renderHandoutsSection`, `renderGeneratorsSection`, `renderWorldAndClocksSection`, `renderPlayerWorldAndClocksBar`, `renderPlayerHandoutChips`, `closeHandoutPopup`, `handleDmToolsClick`, `handleDmToolsInput`, `handleDmToolsChange`, `handlePlayerHandoutClick`, `bindEvents` | Renderizado por `ui-dm.js` e `ui-sheet.js`; `app.js` liga `bindEvents` e `Escape`. | Modelos de encontro são 100% locais do Mestre; relógios ocultos e notas de relógios são filtrados no sync; cartas exibidas abrem popup nos jogadores via `publishHandoutShow()`. |
| **`js/map-engine.js`** | Motor Canvas 2D puro: mapas procedurais (*Masmorra*, *Floresta*, *Taverna*, *Grade*), imagem de fundo, cache LRU de avatares (máx. 12 para 1 GB RAM do iPad Air 1), tokens, auras, objetos, áreas AoE, desenhos, régua e névoa de guerra. | `DND.mapEngine`: `compressImageFile`, `renderMap` | Chamado por `js/ui-map.js` a cada redesenho e por `js/ui-sheet.js` ao comprimir avatar. | Renderiza apenas o que está em `map`; névoa oculta tokens/objetos secretos para jogadores. |
| **`js/ui-map.js`** | Aba **Mapa Tático**: múltiplas cenas, zoom (`75%–150%`), arrasto touch/mouse/setas, inspetor de token (PV/aura/foto), **Sinalizar**, **Desenhar**, **Área de Magia**, **Objetos**, **Régua**, **Névoa** e **Modo TV** (`?tv=1`). | `DND.uiMap`: `bindEvents`, `render`, `setTvMode`, `applyAvatarToCharacterAndTokens`, `isInteracting` | Chamado por `app.js` (aba `map` e guarda `isInteracting()`), `ui-sheet` (sincronização de avatar). | Mestre sincroniza cena ativa sanitizada (`publishMapFull`); jogadores movem apenas seus tokens e ajustam aura (`publishMapTokenMove`, `publishMapTokenAura`). |
| **`js/ui-sheet.js`** | Ficha completa D&D 5.5e do personagem (3 sub-abas: *Atributos & Perícias*, *Ataques, Magias & Habilidades*, *Inventário & Notas*), PV temporário, concentração, descanso longo 5.5e, exaustão e exportação/importação individual `.json`. | `DND.uiSheet`: `bindEvents`, `render` | Chamado por `app.js` sempre que uma aba de personagem está ativa. | Edições enviam `publishCharacterUpdate` com debounce por `charId` para não engasgar a rede. |
| **`js/ui-dm.js`** | Painel exclusivo do **Mestre** (sub-abas: *Combate & Grupo*, *Tempo & Relógios*, *Tesouro*, *Lojas*, *Modelos*, *Cartas*, *Geradores*, *Notas & Backup*), visão geral do grupo, iniciativa, dificuldade 5.5e + XP, cronômetros e backup JSON da campanha. | `DND.uiDm`: `bindEvents`, `render` | Chamado por `app.js` quando `role === 'dm'` e `activeTab === 'dm'`. | `Notas do Mestre` nunca saem do dispositivo; ações de combate e backup sincronizam a mesa inteira via `DND.sync`. |

---

## 3. Glossário de Nomenclatura PT-BR Padronizada

Para evitar mistura de termos em inglês/português e siglas ambíguas na interface:

| Termo Oficial na UI | Uso padronizado (evitar variações antigas) |
| :--- | :--- |
| **Mestre** | Papel e rótulos visíveis ao usuário (substituindo mistura com *DM*; sigla `DM` mantida apenas na aba curta `🛡️ DM` e em chaves internas). |
| **ND** (Nível de Desafio) | Usado em combate, dificuldade 5.5e, modelos de encontro e compêndio (em vez de misturar `CR` / `ND`). |
| **PV** / **CA** / **Perc.** | Pontos de Vida, Classe de Armadura e **Percepção Passiva** (`Perc.`, evitando colisão com `PP` = Peças de Prata). |
| **PC / PP / PE / PO / PL** | Moedas em PT-BR: Peças de Cobre, Prata, Electrum, Ouro e Platina. |
| **Referência Rápida 5.5e** | Modal de regras (`#btn-reference`). |
| **Criações da Mesa** | Aba de conteúdo personalizado dentro do Compêndio (em vez de *Homebrew*). |
| **Tesouro & Baús** | Gerenciador de saque do Mestre e banner dos jogadores (em vez de *Loot*). |
| **Cartas & Imagens** | Exibição de pistas/ilustrações aos jogadores (em vez de *Handouts*). |
| **Sinalizar / Área de Magia / Objetos / Apagar Objeto** | Ferramentas táticas do Mapa (em vez de *Ping*, *AoE*, *Props*, *Apagar Prop*). |
| **Personalizado** | Rótulo uniforme para opções livres no assistente e na ficha (em vez de misturar *Custom* / *Outro*). |
| **Aumento de Atributo / Talento** | Passo do assistente de subida de nível (em vez de *ASI*). |

---

## 4. Principais Correções Aplicadas nesta Revisão Profunda

1. **Segurança & Privacidade**:
   - Escape XSS em `r.total` (`ui-dice.js`), `ch.id` (`ui-dm.js`) e validação `http(s):` nas imagens de cartas (`ui-dm-tools.js`).
   - `buildSanitizedClocks()` remove notas privadas do Mestre; `buildSanitizedCombat()` define `activeIndex = -1` quando o combatente ativo está oculto; `roll-table` em `ui-loot.js` gera estrutura de rolagem válida sem quebrar `formatRollDetail`.
2. **Regras D&D 5.5e (2024)**:
   - Fórmulas de ataque/dano de todas as 12 classes do Assistente corrigidas (Clérigo, Mago, Feiticeiro e Bruxo agora rolam direto sem erro).
   - PV temporário absorve dano antes do PV normal; Descanso Longo recupera todos os Dados de Vida e limpa Concentração; Exaustão 5.5e (`-2` por nível) aplicada em testes, salvaguardas e iniciativa; Subir Nível aplica aumento de CON antes do cálculo de PV (incluindo ganho retroativo).
3. **Sync P2P & Estabilidade no iPad Air 1 (Safari 12.1)**:
   - `full_sync` preserva a aba do Mapa, revalida `myCharId` e importa logs em lote (1 `save()`/`emit()`).
   - Debounce por `charId` em `sync.js`, sincronização dedicada de aura (`publishMapTokenAura`), timeout `PINGRESP` (10s) no MQTT, timeout de 12s na busca Open5e, cache LRU de 12 imagens no Canvas e preservação de foco ao digitar no chat, busca e ficha.
   - Zero recursos proibidos no Safari 12.1 (sem `?.`, `??`, `replaceAll`, `flex gap`, `backdrop-filter`, `clamp()`), validado automaticamente por `node tests/integration-audit.test.js`.
