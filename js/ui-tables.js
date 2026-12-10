/* ==========================================================================
   Tabelas Aleatórias & Geradores D&D 5.5e (Compatível com Safari 12.1 / iOS 12)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var CUSTOM_TABLES_KEY = 'dnd55_custom_tables_v1';
  var SPECIES_LIST = ['Humano', 'Elfo', 'Anão', 'Orc', 'Tiefling', 'Draconato'];

  var BUILTIN_TABLES = [
    {
      id: 'enc_floresta',
      name: 'Encontros: Floresta',
      category: 'Encontros',
      entries: [
        {
          text: 'Matilha de Lobos espreitando entre os troncos (2 a 4 lobos buscando cercar a retaguarda).',
          encounter: {
            name: 'Lobo da Floresta',
            hpMax: 11,
            ac: 13,
            cr: '1/4',
            initBonus: 2,
            notes: 'Mordida: +4 para acertar, 2d4+2 perfurante (CD 11 FOR ou cai). Táticas de Matilha.'
          }
        },
        {
          text: 'Emboscada Goblin nas copas das árvores com flechas curtas e gritos de distração.',
          encounter: {
            name: 'Goblin Emboscador',
            hpMax: 10,
            ac: 15,
            cr: '1/4',
            initBonus: 2,
            notes: 'Cimitarra/Arco Curto: +4 (1d6+2). Fuga Ágil (Desengajar ou Esconder como Ação Bônus).'
          }
        },
        {
          text: 'Um Urso-Coruja territorial ruge ao sentir invasores perto de seu ninho de ossos.',
          encounter: {
            name: 'Urso-Coruja',
            hpMax: 59,
            ac: 13,
            cr: '3',
            initBonus: 1,
            notes: 'Ataque Múltiplo (Bico +7, 1d10+5 perf; Garras +7, 2d8+5 cort). Visão no Escuro 18 m.'
          }
        },
        {
          text: 'Uma Aranha Gigante desce silenciosamente de teias estendidas sobre a trilha estreita.',
          encounter: {
            name: 'Aranha Gigante',
            hpMax: 26,
            ac: 14,
            cr: '1',
            initBonus: 3,
            notes: 'Mordida: +5 (1d8+3 perf + 2d8 veneno, CD 11 CON metade). Teia (Recarga 5-6): Impedido.'
          }
        },
        {
          text: 'Javali Gigante enfurecido investe pela clareira derrubando arbustos ao redor.',
          encounter: {
            name: 'Javali Gigante',
            hpMax: 42,
            ac: 12,
            cr: '2',
            initBonus: 0,
            notes: 'Presas: +5 (2d6+3 cort). Investida (+2d6 e CD 13 FOR ou cai). Implacável (1x/descanso).'
          }
        },
        {
          text: 'Dríade protetora de um carvalho ancestral exige saber as intenções do grupo na mata.',
          encounter: {
            name: 'Dríade Protetora',
            hpMax: 22,
            ac: 16,
            cr: '1',
            initBonus: 1,
            notes: 'Pele de Casca ativa (CA 16). Encanto Feérico (CD 14 SAB), Passos pelas Árvores, Constrição.'
          }
        },
        {
          text: 'Lobo Atroz alfa surge sob a sombra das árvores com olhos âmbar reluzentes.',
          encounter: {
            name: 'Lobo Atroz',
            hpMax: 37,
            ac: 14,
            cr: '1',
            initBonus: 2,
            notes: 'Mordida: +5 (2d6+3 perf, CD 13 FOR ou cai). Táticas de Matilha; Deslocamento 15 m.'
          }
        },
        {
          text: 'Um Arbusto Errante desperta de um monte de folhas úmidas e tenta envolver o batedor.',
          encounter: {
            name: 'Arbusto Errante',
            hpMax: 136,
            ac: 15,
            cr: '5',
            initBonus: -1,
            notes: 'Ataque Múltiplo (2x Pancada +7, 2d8+4 cont). Absorve dano elétrico; Engolfar (CD 14).'
          }
        },
        {
          text: 'Capitão Bandido e seus salteadores bloqueiam a trilha com uma árvore derrubada.',
          encounter: {
            name: 'Capitão Bandido',
            hpMax: 65,
            ac: 15,
            cr: '2',
            initBonus: 3,
            notes: 'Ataque Múltiplo: 2x Cimitarra (+5, 1d6+3) + 1x Adaga (+5, 1d4+3). Aparar (Reação +2 CA).'
          }
        },
        {
          text: 'Alce Gigante de galhada prateada observa o acampamento em silêncio solene.',
          encounter: {
            name: 'Alce Gigante',
            hpMax: 42,
            ac: 14,
            cr: '2',
            initBonus: 3,
            notes: 'Chifrada: +6 (2d6+4 cont). Investida (+2d6 e CD 14 FOR ou cai). Cascos contra alvo caído.'
          }
        }
      ]
    },
    {
      id: 'enc_masmorra',
      name: 'Encontros: Masmorra',
      category: 'Encontros',
      entries: [
        {
          text: 'Patrulha de Esqueletos marcha pelos corredores com espadas curtas enferrujadas.',
          encounter: {
            name: 'Esqueleto Guerreiro',
            hpMax: 13,
            ac: 13,
            cr: '1/4',
            initBonus: 2,
            notes: 'Espada Curta ou Arco Curto: +4 (1d6+2). Vulnerável a contundente; imune a veneno.'
          }
        },
        {
          text: 'Um Cubo Gelatinoso quase transparente desliza lentamente preenchendo o corredor de pedra.',
          encounter: {
            name: 'Cubo Gelatinoso',
            hpMax: 84,
            ac: 6,
            cr: '2',
            initBonus: -4,
            notes: 'Pseudópode: +4 (3d6 ácido). Engolfar (CD 12 DES): Impedido + 6d6 ácido por turno.'
          }
        },
        {
          text: 'Um baú ornamentado no canto da sala revela dentes afiados e língua adesiva: é um Mímico!',
          encounter: {
            name: 'Mímico',
            hpMax: 58,
            ac: 12,
            cr: '2',
            initBonus: 1,
            notes: 'Pseudópode: +5 (1d8+3 cont + Agarrado CD 13). Mordida: +5 (1d8+3 perf + 1d8 ácido).'
          }
        },
        {
          text: 'Uma estátua de Gárgula salta do pedestal alto assim que a luz das tochas a toca.',
          encounter: {
            name: 'Gárgula',
            hpMax: 52,
            ac: 15,
            cr: '2',
            initBonus: 0,
            notes: 'Ataque Múltiplo (Mordida +4, 1d6+2; Garras +4, 1d6+2). Resistência a dano não mágico.'
          }
        },
        {
          text: 'Carniçais famintos rastejam para fora de sarcófagos rachados buscando carne fresca.',
          encounter: {
            name: 'Carniçal',
            hpMax: 22,
            ac: 12,
            cr: '1',
            initBonus: 2,
            notes: 'Garras: +4 (2d4+2 cort, CD 10 CON ou Paralisado 1 min). Mordida: +2 (2d6+2 perf).'
          }
        },
        {
          text: 'Armadura Animada ergue a espada longa quando alguém tenta cruzar a porta selada.',
          encounter: {
            name: 'Armadura Animada',
            hpMax: 33,
            ac: 18,
            cr: '1',
            initBonus: 0,
            notes: 'Ataque Múltiplo: 2x Pancada (+4, 1d6+2 cont). Imune a veneno e dano psíquico.'
          }
        },
        {
          text: 'Bugbear vigia das sombras prepara um golpe brutal escondido atrás de uma pilastra.',
          encounter: {
            name: 'Bugbear Guerreiro',
            hpMax: 27,
            ac: 16,
            cr: '1',
            initBonus: 2,
            notes: 'Maça Estrela: +4 (2d8+2 perf). Ataque Surpresa (+2d6 no primeiro turno). Furtividade +6.'
          }
        },
        {
          text: 'Uma Gosma Ocre escorre pelas rachaduras do teto pingando ácido no chão de laje.',
          encounter: {
            name: 'Gosma Ocre',
            hpMax: 45,
            ac: 8,
            cr: '2',
            initBonus: -2,
            notes: 'Pseudópode: +4 (2d6+2 cont + 1d6 ácido). Divide-se ao sofrer dano elétrico ou cortante.'
          }
        },
        {
          text: 'Espectro translúcido emerge da parede de pedra drenando o calor da sala.',
          encounter: {
            name: 'Espectro',
            hpMax: 22,
            ac: 12,
            cr: '1',
            initBonus: 2,
            notes: 'Dreno de Vida: +4 (3d6 necrótico, CD 10 CON ou reduz PV máximo). Movimento Incorpóreo.'
          }
        },
        {
          text: 'Enxame de Ratos famintos jorra de uma grade quebrada no piso da masmorra.',
          encounter: {
            name: 'Enxame de Ratos',
            hpMax: 24,
            ac: 10,
            cr: '1/4',
            initBonus: 0,
            notes: 'Mordidas: +2 (2d6 perf, ou 1d6 com metade dos PV). Ocupa espaço de outra criatura.'
          }
        }
      ]
    },
    {
      id: 'enc_estrada_cidade',
      name: 'Encontros: Estrada & Cidade',
      category: 'Encontros',
      entries: [
        {
          text: 'Salteadores mascarados exigem pedágio abusivo na ponte de madeira da estrada real.',
          encounter: {
            name: 'Bandido da Estrada',
            hpMax: 11,
            ac: 12,
            cr: '1/8',
            initBonus: 1,
            notes: 'Cimitarra: +3 (1d6+1 cort) ou Besta Leve: +3 (1d8+1 perf, 24/96 m).'
          }
        },
        {
          text: 'Um Espião da guilda local segue o grupo pelos becos ouvindo cada palavra dita.',
          encounter: {
            name: 'Espião da Guilda',
            hpMax: 27,
            ac: 12,
            cr: '1',
            initBonus: 2,
            notes: 'Ataque Múltiplo: 2x Espada Curta (+4, 1d6+2). Ataque Furtivo +2d6; Ação Astuta.'
          }
        },
        {
          text: 'Veterano mercenário bloqueia a entrada da estalagem cobrando uma dívida antiga.',
          encounter: {
            name: 'Veterano Mercenário',
            hpMax: 58,
            ac: 17,
            cr: '3',
            initBonus: 1,
            notes: 'Ataque Múltiplo: 2x Espada Longa (+5, 1d8+3) + 1x Espada Curta (+5, 1d6+3).'
          }
        },
        {
          text: 'Capangas de taverna cercam a mesa procurando briga depois de uma aposta perdida.',
          encounter: {
            name: 'Capanga de Taverna',
            hpMax: 32,
            ac: 11,
            cr: '1/2',
            initBonus: 0,
            notes: 'Ataque Múltiplo: 2x Maça (+4, 1d6+2 cont). Táticas de Matilha com aliados próximos.'
          }
        },
        {
          text: 'Fanático de um culto proibido prega num beco cercado por símbolos riscados a giz.',
          encounter: {
            name: 'Fanático do Culto',
            hpMax: 33,
            ac: 13,
            cr: '2',
            initBonus: 2,
            notes: 'Ataque Múltiplo: 2x Adaga (+4, 1d4+2). Magias (CD 11): Comando, Imobilizar Pessoa, Chama.'
          }
        },
        {
          text: 'Patrulha da Guarda municipal exige documentos e inspeciona as mochilas do grupo.',
          encounter: {
            name: 'Guarda da Patrulha',
            hpMax: 11,
            ac: 16,
            cr: '1/8',
            initBonus: 1,
            notes: 'Lança: +3 (1d6+1 perf, ou 1d8+1 com duas mãos). Percepção +2.'
          }
        },
        {
          text: 'Um Cavaleiro errante com brasão arranhado desafia o guerreiro mais forte para um duelo.',
          encounter: {
            name: 'Cavaleiro Errante',
            hpMax: 52,
            ac: 18,
            cr: '3',
            initBonus: 0,
            notes: 'Ataque Múltiplo: 2x Espada Grande (+5, 2d6+3). Liderança (+1d4 para aliados); Aparar.'
          }
        },
        {
          text: 'Um Doppelganger disfarçado de taverneiro tenta trocar a bolsa de um personagem.',
          encounter: {
            name: 'Doppelganger',
            hpMax: 52,
            ac: 14,
            cr: '3',
            initBonus: 4,
            notes: 'Ataque Múltiplo: 2x Pancada (+6, 1d6+4). Ler Pensamentos; Ataque Surpresa (+3d6).'
          }
        },
        {
          text: 'Mago aprendiz em fuga derruba pergaminhos fumegantes enquanto corre pela praça.',
          encounter: {
            name: 'Mago Aprendiz',
            hpMax: 9,
            ac: 10,
            cr: '1/4',
            initBonus: 0,
            notes: 'Raio de Fogo (+4, 1d10 fogo). Magias: Mãos Flamejantes, Escudo Arcano, Disfarçar-se.'
          }
        },
        {
          text: 'Assassino silencioso observa o grupo dos telhados com lâmina revestida de veneno.',
          encounter: {
            name: 'Assassino Contratado',
            hpMax: 78,
            ac: 15,
            cr: '8',
            initBonus: 3,
            notes: 'Espada Curta: +6 (1d6+3 + 7d6 veneno, CD 15 CON metade). Assassinar e Evasão.'
          }
        }
      ]
    },
    {
      id: 'enc_pantano_subterraneo',
      name: 'Encontros: Pântano & Subterrâneo',
      category: 'Encontros',
      entries: [
        {
          text: 'Um Crocodilo enorme salta da água turva tentando arrastar o alvo para o fundo.',
          encounter: {
            name: 'Crocodilo do Pântano',
            hpMax: 19,
            ac: 12,
            cr: '1/2',
            initBonus: 0,
            notes: 'Mordida: +4 (1d10+2 perf + Agarrado/Impedido CD 12). Prende respiração por 15 min.'
          }
        },
        {
          text: 'Caçadores do Povo-Lagarto emergem dos juncos com dardos e escudos de casco.',
          encounter: {
            name: 'Homem-Lagarto',
            hpMax: 22,
            ac: 15,
            cr: '1/2',
            initBonus: 0,
            notes: 'Ataque Múltiplo: Mordida (+4, 1d6+2) + Clava/Azagaia (+4, 1d6+2). Nadador ágil.'
          }
        },
        {
          text: 'Um Troll faminto sai da neblina do brejo farejando sangue e carne quente.',
          encounter: {
            name: 'Troll do Brejo',
            hpMax: 84,
            ac: 15,
            cr: '5',
            initBonus: 1,
            notes: 'Ataque Múltiplo: 1x Mordida (+7, 1d6+4) + 2x Garras (+7, 2d6+4). Regenera 10 PV/turno (fogo/ácido bloqueia).'
          }
        },
        {
          text: 'Luzes pálidas dançam sobre o lodo: um Fogo-Fátuo tenta atrair os heróis para areia movediça.',
          encounter: {
            name: 'Fogo-Fátuo',
            hpMax: 22,
            ac: 19,
            cr: '2',
            initBonus: 9,
            notes: 'Choque: +4 (2d8 elétrico). Invisibilidade; Consumir Vida contra caídos (CD 10 CON).'
          }
        },
        {
          text: 'Uma Bruxa Verde oferece um acordo tentador em sua cabana suspensa sobre ciprestes.',
          encounter: {
            name: 'Bruxa Verde',
            hpMax: 82,
            ac: 17,
            cr: '3',
            initBonus: 1,
            notes: 'Garras: +6 (2d8+4 cort). Aparência Ilusória, Passagem Invisível, Mímica vocal.'
          }
        },
        {
          text: 'Um Manto Sombrio despenca de uma estalactite no túnel escuro apagando as luzes.',
          encounter: {
            name: 'Manto Sombrio',
            hpMax: 22,
            ac: 11,
            cr: '1/2',
            initBonus: 1,
            notes: 'Esmagar: +5 (1d6+3 + agarra cabeça, alvo cego e sufocando). Aura de Escuridão.'
          }
        },
        {
          text: 'Batedores Duergar emergem da invisibilidade nas galerias subterrâneas exigindo tributo.',
          encounter: {
            name: 'Duergar Batedor',
            hpMax: 26,
            ac: 16,
            cr: '1',
            initBonus: 0,
            notes: 'Picareta de Guerra: +4 (1d8+2, ou 2d8+2 Enorme). Aumentar e Invisibilidade (1x/descanso).'
          }
        },
        {
          text: 'Estalos ecoam na caverna antes de um Horror de Gancho saltar das rochas.',
          encounter: {
            name: 'Horror de Gancho',
            hpMax: 75,
            ac: 15,
            cr: '3',
            initBonus: 0,
            notes: 'Ataque Múltiplo: 2x Gancho (+6, 2d6+4 perf). Percepção às Cegas 18 m (ecolocalização).'
          }
        },
        {
          text: 'Verme Carniceiro rasteja pelas paredes úmidas deixando rastro de muco paralisante.',
          encounter: {
            name: 'Verme Carniceiro',
            hpMax: 51,
            ac: 13,
            cr: '2',
            initBonus: 1,
            notes: 'Tentáculos: +8 (1d4+2 veneno, CD 13 CON ou Paralisado) + Mordida: +4 (2d4+2 perf).'
          }
        },
        {
          text: 'Um Slaad Vermelho perdido nas profundezas avança com garras infectadas pelo caos.',
          encounter: {
            name: 'Slaad Vermelho',
            hpMax: 93,
            ac: 14,
            cr: '5',
            initBonus: 1,
            notes: 'Ataque Múltiplo: 1x Mordida (+6, 2d4+3) + 2x Garras (+6, 2d4+3). Regenera 10 PV/turno.'
          }
        }
      ]
    },
    {
      id: 'evt_viagem',
      name: 'Eventos de Viagem & Acampamento',
      category: 'Exploração',
      entries: [
        { text: 'Tempestade súbita alaga a trilha: visibilidade cai para 9 m e exige teste de Sobrevivência CD 13 para achar abrigo seco.' },
        { text: 'Um mercador ambulante com carroça emperrada oferece descontos ou um rumor raro em troca de ajuda.' },
        { text: 'Vocês encontram um marco de pedra coberto de runas antigas que brilham suavemente ao anoitecer (Arcanismo CD 14).' },
        { text: 'Fogueira ainda morna de um acampamento recém-abandonado; há pegadas apressadas rumo ao norte e uma bolsa esquecida.' },
        { text: 'Durante a vigília, um dos personagens tem um sonho vívido sobre o próximo vilão ou um segredo da missão.' },
        { text: 'A ponte à frente desabou com as chuvas; atravessar o rio caudaloso exige Atletismo CD 14 ou um desvio de meio dia.' },
        { text: 'Uma caravana de peregrinos divide sopa quente e conta boatos atualizados da cidade mais próxima.' },
        { text: 'Fonte natural cristalina escondida entre musgos: quem beber recupera 1d4+1 PV (apenas uma vez por criatura).' },
        { text: 'Um corvo com fita vermelha na pata pousa perto da fogueira carregando um bilhete cifrado em seu bico.' },
        { text: 'Nevoeiro denso e gelado envolve o acampamento; sons parecem vir de todas as direções (Percepção CD 15).' },
        { text: 'Um pequeno santuário esquecido à beira da estrada oferece bênção: quem deixar uma oferenda ganha +1d4 no próximo teste.' },
        { text: 'Um batedor ferido cambaleia até o acampamento avisando sobre um perigo iminente a menos de uma hora dali.' }
      ]
    },
    {
      id: 'trinkets_55e',
      name: 'Bugigangas (Trinkets) & Curiosidades 5.5e',
      category: 'Tesouros',
      entries: [
        {
          text: 'Uma chave de bronze antiga que permanece sempre gelada ao toque, mesmo perto do fogo.',
          lootItem: { name: 'Chave de Bronze Gélida', qty: 1, tag: 'Bugiganga', notes: 'Sempre fria ao toque, origem desconhecida.' }
        },
        {
          text: 'Ampulheta minúscula de vidro azul cuja areia escorre para cima em noites de lua cheia.',
          lootItem: { name: 'Ampulheta Invertida', qty: 1, tag: 'Bugiganga', notes: 'Areia sobe sob lua cheia.' }
        },
        {
          text: 'Moeda de prata cunhada com duas faces idênticas de um rei sem olhos.',
          lootItem: { name: 'Moeda do Rei Sem Olhos', qty: 1, tag: 'Bugiganga', notes: 'Duas faces iguais de prata gasta.' }
        },
        {
          text: 'Frasco selado contendo uma espiral de fumaça violeta que reage à voz do portador.',
          lootItem: { name: 'Frasco de Fumaça Violeta', qty: 1, tag: 'Bugiganga', notes: 'A fumaça dança ao som de sussurros.' }
        },
        {
          text: 'Dado de marfim de seis lados onde todas as faces mostram um pequeno crânio sorridente.',
          lootItem: { name: 'Dado de Marfim Macabro', qty: 1, tag: 'Bugiganga', notes: 'Seis faces com crânio entalhado.' }
        },
        {
          text: 'Bússola de latão quebrada cuja agulha sempre aponta para a fonte de magia mais próxima.',
          lootItem: { name: 'Bússola de Latão Curiosa', qty: 1, tag: 'Bugiganga', notes: 'Gira freneticamente perto de magia.' }
        },
        {
          text: 'Pena de coruja petrificada que nunca acumula poeira nem se molha na chuva.',
          lootItem: { name: 'Pena Petrificada Imaculada', qty: 1, tag: 'Bugiganga', notes: 'Repelente a água e sujeira.' }
        },
        {
          text: 'Carta de tarô pintada à mão mostrando uma torre em chamas; o nome do portador surge no verso.',
          lootItem: { name: 'Carta da Torre Flamejante', qty: 1, tag: 'Bugiganga', notes: 'Traz o nome do portador em tinta dourada.' }
        },
        {
          text: 'Anel de ferro sem joias que vibra suavemente quando um dragão ou grande fera está por perto.',
          lootItem: { name: 'Anel de Ferro Vibrante', qty: 1, tag: 'Bugiganga', notes: 'Vibra levemente diante de grandes perigos.' }
        },
        {
          text: 'Pequena caixa de música enferrujada que toca uma melodia esquecida que acalma crianças.',
          lootItem: { name: 'Caixa de Música Antiga', qty: 1, tag: 'Bugiganga', notes: 'Toca uma canção de ninar élfica.' }
        },
        {
          text: 'Dente de lobo perfurado e amarrado em fio de couro com uma runa anã de proteção.',
          lootItem: { name: 'Amuleto de Dente Rúnico', qty: 1, tag: 'Bugiganga', notes: 'Entalhado com runa anã tradicional.' }
        },
        {
          text: 'Esfera de cristal opaco que mostra o clima do dia seguinte se agitada três vezes.',
          lootItem: { name: 'Esfera de Previsão do Tempo', qty: 1, tag: 'Bugiganga', notes: 'Mostra nuvens, sol ou chuva em miniatura.' }
        },
        {
          text: 'Selo de cera com o brasão de uma casa nobre extinta há três séculos.',
          lootItem: { name: 'Sinete de Casa Extinta', qty: 1, tag: 'Bugiganga', notes: 'Brasão de grifo coroado.' }
        },
        {
          text: 'Fragmento de espelho prateado que reflete o ambiente como ele parecia um minuto atrás.',
          lootItem: { name: 'Caco de Espelho Atrasado', qty: 1, tag: 'Bugiganga', notes: 'Reflexo com atraso de 1 minuto.' }
        },
        {
          text: 'Caderno de bolso com páginas em branco onde anotações somem após 24 horas.',
          lootItem: { name: 'Caderno de Tinta Efêmera', qty: 1, tag: 'Bugiganga', notes: 'O que é escrito desaparece no dia seguinte.' }
        },
        {
          text: 'Botão de casaco feito de âmbar contendo um inseto dourado perfeitamente preservado.',
          lootItem: { name: 'Botão de Âmbar Dourado', qty: 1, tag: 'Bugiganga', notes: 'Peça rara de colecionador.' }
        }
      ]
    },
    {
      id: 'crit_falha',
      name: 'Críticos & Falhas Dramáticas',
      category: 'Combate',
      entries: [
        { text: '[CRÍTICO] Golpe Devastador: além do dano crítico, o impacto empurra o alvo 3 m para trás.' },
        { text: '[CRÍTICO] Brecha na Guarda: o alvo fica desestabilizado e o próximo ataque aliado contra ele ganha Vantagem.' },
        { text: '[CRÍTICO] Golpe Atordoante: o alvo faz salvaguarda de CON CD 13 ou perde sua Reação até o próximo turno.' },
        { text: '[CRÍTICO] Ferimento Sangrante: o alvo sofre 1d4 de dano extra no início do próximo turno (estancado por cura ou Ação).' },
        { text: '[CRÍTICO] Ímpeto Heroico: o atacante recupera o fôlego e ganha 1d6 PV temporários até o fim do combate.' },
        { text: '[CRÍTICO] Desarme Preciso: o golpe abala o inimigo, impondo Desvantagem no próximo ataque dele.' },
        { text: '[FALHA] Passo em Falso: o atacante escorrega no terreno e cai Caído (pode gastar metade do deslocamento para levantar).' },
        { text: '[FALHA] Guarda Aberta: o golpe passa longe e o próximo ataque contra você antes do seu turno tem Vantagem.' },
        { text: '[FALHA] Arma Presa ou Escorregadia: você precisa gastar sua Interação de Objeto para firmar a empunhadura novamente.' },
        { text: '[FALHA] Fogo Amigo de Raspão: o ataque acerta um obstáculo próximo, levantando poeira ou faíscas que atrapalham a visão.' },
        { text: '[FALHA] Esforço Excessivo: você perde o equilíbrio e seu deslocamento cai pela metade até o fim do turno.' },
        { text: '[FALHA] Munição ou Componente Perdido: a corda escapa ou o gesto falha, atrasando o ritmo até a próxima ação.' }
      ]
    },
    {
      id: 'nomes_especie',
      name: 'Nomes de Fantasia por Espécie',
      category: 'Nomes',
      entries: [
        { species: 'Humano', text: '[Humano] Aldric Valen — nome tradicional de famílias da guarda ou nobreza fronteiriça.' },
        { species: 'Humano', text: '[Humano] Seraphina Costa — comum entre navegadores, mercadores e bardos das cidades livres.' },
        { species: 'Humano', text: '[Humano] Bramwell Ferro — típico de ferreiros, artesãos e viajantes das terras altas.' },
        { species: 'Humano', text: '[Humano] Helena Marfim — usado por estudiosos, cleros urbanos e diplomatas.' },
        { species: 'Elfo', text: '[Elfo] Aelar Folhalua — linhagem antiga de guardiões das florestas sob o luar.' },
        { species: 'Elfo', text: '[Elfo] Lyra Brisaestrela — nome melódico associado a arcanistas e exploradores feéricos.' },
        { species: 'Elfo', text: '[Elfo] Theren Orvalhoprata — tradicional entre patrulheiros e arqueiros silenciosos.' },
        { species: 'Elfo', text: '[Elfo] Sylvara Alvorada — nome solene de sábios, cantores de lâminas e diplomatas.' },
        { species: 'Anão', text: '[Anão] Thorin Forjaforte — clã respeitado de armeiros e defensores das fortalezas de pedra.' },
        { species: 'Anão', text: '[Anão] Helga Pedraverde — linhagem de mineradores de gemas e clérigos da bigorna.' },
        { species: 'Anão', text: '[Anão] Brokk Barbaferro — veterano de túnel, cervejeiro mestre ou engenheiro de cerco.' },
        { species: 'Anão', text: '[Anão] Dagna Martelouro — família de ourives, runólogos e mercadores de caravanas.' },
        { species: 'Orc', text: '[Orc] Grommash Presaforte — nome de campeão respeitado por coragem e resistência (5.5e).' },
        { species: 'Orc', text: '[Orc] Shautha Cinzavento — batedora veloz das estepes, guia e protetora do clã.' },
        { species: 'Orc', text: '[Orc] Dench Quebrapedra — guerreiro ou ferreiro conhecido por força implacável.' },
        { species: 'Orc', text: '[Orc] Baggi Chamarubra — líder espiritual, druida das brasas ou estrategista.' },
        { species: 'Tiefling', text: '[Tiefling] Mordai Esperança — nome de virtude adotado por quem trilha o próprio destino.' },
        { species: 'Tiefling', text: '[Tiefling] Kallista Veredito — elegante e incisivo, comum entre investigadores e bruxos.' },
        { species: 'Tiefling', text: '[Tiefling] Damakos Brasa — marcado pela herança infernal, carismático e destemido.' },
        { species: 'Tiefling', text: '[Tiefling] Orianna Segredo — nome de virtude favorito de ladinos, bardos e diplomatas.' },
        { species: 'Draconato', text: '[Draconato] Balasar Escamachama — clã orgulhoso de linhagem dourada ou vermelha.' },
        { species: 'Draconato', text: '[Draconato] Akra Ventotrova — associada a draconatos de linhagem azul ou bronze.' },
        { species: 'Draconato', text: '[Draconato] Rhogar Presagelo — nome de paladinos e guerreiros de sopro gélido.' },
        { species: 'Draconato', text: '[Draconato] Surina Auroraprata — clã conhecido por honra, disciplina e diplomacia.' }
      ]
    }
  ];

  var uiState = {
    isOpen: false,
    category: 'Todas',
    selectedTableId: 'enc_floresta',
    speciesFilter: '',
    lastRoll: null,
    history: [],
    showCreateForm: false,
    showEntries: false,
    draftTitle: '',
    draftCategory: 'Personalizada',
    draftEntries: ''
  };

  var eventsBound = false;

  function isDmRole() {
    return Boolean(stateMod && stateMod.data && stateMod.data.settings && stateMod.data.settings.role === 'dm');
  }

  function normalizeCustomTable(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var name = String(raw.name || '').trim();
    if (!name) return null;
    var rawEntries = Array.isArray(raw.entries) ? raw.entries : [];
    var cleanEntries = [];
    for (var i = 0; i < rawEntries.length; i++) {
      var item = rawEntries[i];
      if (typeof item === 'string') {
        var s = item.trim();
        if (s) cleanEntries.push({ text: s });
      } else if (item && typeof item.text === 'string' && item.text.trim()) {
        cleanEntries.push({ text: item.text.trim() });
      }
    }
    if (cleanEntries.length === 0) return null;
    return {
      id: raw.id ? String(raw.id) : utils.uid('ctbl'),
      name: name,
      category: String(raw.category || 'Personalizada').trim() || 'Personalizada',
      isCustom: true,
      entries: cleanEntries
    };
  }

  function loadCustomTables() {
    var raw = utils.lsGet(CUSTOM_TABLES_KEY, '[]');
    if (!raw) return [];
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      var out = [];
      for (var i = 0; i < parsed.length; i++) {
        var norm = normalizeCustomTable(parsed[i]);
        if (norm) out.push(norm);
      }
      return out;
    } catch (e) {
      return [];
    }
  }

  function saveCustomTables(list) {
    var safeList = Array.isArray(list) ? list : [];
    return utils.lsSet(CUSTOM_TABLES_KEY, JSON.stringify(safeList));
  }

  function addCustomTable(title, entriesText, category) {
    var cleanTitle = String(title || '').trim();
    if (!cleanTitle) {
      return { error: 'Informe um título para a tabela.' };
    }
    var lines = String(entriesText || '').split(/\r?\n/);
    var entries = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line) {
        entries.push({ text: line });
      }
    }
    if (entries.length === 0) {
      return { error: 'Adicione pelo menos uma entrada (uma por linha).' };
    }
    var customList = loadCustomTables();
    var newTable = {
      id: utils.uid('ctbl'),
      name: cleanTitle,
      category: String(category || 'Personalizada').trim() || 'Personalizada',
      isCustom: true,
      entries: entries
    };
    customList.push(newTable);
    saveCustomTables(customList);
    return { table: newTable };
  }

  function deleteCustomTable(tableId) {
    if (!tableId) return false;
    var customList = loadCustomTables();
    var next = [];
    var removed = false;
    for (var i = 0; i < customList.length; i++) {
      if (customList[i].id === tableId) {
        removed = true;
      } else {
        next.push(customList[i]);
      }
    }
    if (removed) {
      saveCustomTables(next);
    }
    return removed;
  }

  function getAllTables() {
    var out = [];
    var i;
    for (i = 0; i < BUILTIN_TABLES.length; i++) {
      out.push(BUILTIN_TABLES[i]);
    }
    var custom = loadCustomTables();
    for (i = 0; i < custom.length; i++) {
      out.push(custom[i]);
    }
    return out;
  }

  function getTableById(tableId) {
    var all = getAllTables();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === tableId) return all[i];
    }
    return null;
  }

  function rollTable(tableOrId, options) {
    var opts = options || {};
    var table = typeof tableOrId === 'string' ? getTableById(tableOrId) : tableOrId;
    if (!table || !Array.isArray(table.entries) || table.entries.length === 0) {
      return null;
    }

    var pool = table.entries;
    if (opts.species) {
      var targetSp = String(opts.species).toLowerCase();
      var filtered = [];
      for (var i = 0; i < table.entries.length; i++) {
        if (table.entries[i].species && String(table.entries[i].species).toLowerCase() === targetSp) {
          filtered.push(table.entries[i]);
        }
      }
      if (filtered.length > 0) {
        pool = filtered;
      }
    }

    var idx = Math.floor(Math.random() * pool.length);
    var picked = pool[idx];
    return {
      tableId: table.id,
      tableName: table.name,
      category: table.category || 'Geral',
      index: idx,
      rollNumber: idx + 1,
      totalEntries: pool.length,
      species: opts.species || (picked && picked.species ? picked.species : ''),
      entry: utils.deepClone(picked),
      ts: Date.now()
    };
  }

  function buildCombatEntryFromEncounter(encounter) {
    if (!encounter) return null;
    var hpMax = Math.max(1, utils.toInt(encounter.hpMax, 10));
    var ac = Math.max(1, utils.toInt(encounter.ac, 12));
    var initBonus = utils.toInt(encounter.initBonus, 0);
    var initVal = Math.floor(Math.random() * 20) + 1 + initBonus;
    if (DND.dice && typeof DND.dice.rollFormula === 'function') {
      var formula = '1d20' + (initBonus === 0 ? '' : (initBonus > 0 ? '+' + initBonus : String(initBonus)));
      var r = DND.dice.rollFormula(formula, {
        roller: encounter.name || 'Encontro',
        label: 'Iniciativa'
      });
      if (r && !r.error) {
        initVal = r.total;
      }
    }
    var crStr = encounter.cr !== undefined && encounter.cr !== null ? String(encounter.cr) : '';
    return {
      id: utils.uid('cmb'),
      name: String(encounter.name || 'Criatura'),
      init: initVal,
      hp: hpMax,
      hpMax: hpMax,
      ac: ac,
      cr: crStr,
      type: 'npc',
      charId: '',
      visibleToPlayers: true,
      showHpToPlayers: false,
      conditions: [],
      notes: String(encounter.notes || '')
    };
  }

  function sendEncounterToCombat(encounter) {
    if (!isDmRole() || !encounter) return null;
    if (!stateMod.data.combat) {
      stateMod.data.combat = { round: 1, activeIndex: 0, entries: [], timers: [] };
    }
    if (!Array.isArray(stateMod.data.combat.entries)) {
      stateMod.data.combat.entries = [];
    }
    var entry = buildCombatEntryFromEncounter(encounter);
    if (!entry) return null;
    stateMod.data.combat.entries.push(entry);
    stateMod.save();
    if (DND.sync && typeof DND.sync.publishCombatUpdate === 'function') {
      DND.sync.publishCombatUpdate();
    }
    stateMod.emit('change', { source: 'tables_combat' });
    utils.showToast(entry.name + ' (ND ' + (entry.cr || '?') + ') enviado ao Combate!');
    return entry;
  }

  function sendRollToChat(rollResult) {
    if (!rollResult || !rollResult.entry) return null;
    var settings = (stateMod && stateMod.data && stateMod.data.settings) || {};
    var role = settings.role === 'dm' ? 'dm' : 'player';
    var senderName = settings.displayName || (role === 'dm' ? 'Mestre' : 'Jogador');
    var msgText = '[' + rollResult.tableName + ' #' + rollResult.rollNumber + '/' + rollResult.totalEntries + '] ' + rollResult.entry.text;
    var chatObj = {
      id: utils.uid('chat'),
      ts: Date.now(),
      senderId: '',
      senderName: senderName,
      senderRole: role,
      target: 'all',
      targetName: 'Todos',
      text: msgText
    };
    stateMod.addChatMessage(chatObj);
    if (DND.sync && typeof DND.sync.publishChatMessage === 'function') {
      DND.sync.publishChatMessage(chatObj);
    }
    utils.showToast('Resultado enviado ao Chat da Mesa!');
    return chatObj;
  }

  function saveRollToDmNotes(rollResult) {
    if (!isDmRole() || !rollResult || !rollResult.entry) return false;
    if (!Array.isArray(stateMod.data.dmNotes) || stateMod.data.dmNotes.length === 0) {
      stateMod.data.dmNotes = [
        { id: utils.uid('note'), title: 'Sessão Atual', content: '' }
      ];
    }
    var note = stateMod.data.dmNotes[0];
    var line = '[' + rollResult.tableName + ' #' + rollResult.rollNumber + '] ' + rollResult.entry.text;
    if (rollResult.entry.encounter) {
      var enc = rollResult.entry.encounter;
      line += ' (' + enc.name + ' | PV ' + enc.hpMax + ' | CA ' + enc.ac + ' | ND ' + (enc.cr || '?') + ')';
    }
    var existing = String(note.content || '');
    note.content = existing ? (existing + '\n- ' + line) : ('- ' + line);
    stateMod.saveDmNotes();
    stateMod.emit('change', { source: 'tables_dm_note' });
    utils.showToast('Salvo nas Notas do DM (' + (note.title || 'Sessão Atual') + ')!');
    return true;
  }

  function open(tableId) {
    if (tableId && getTableById(tableId)) {
      uiState.selectedTableId = tableId;
    } else if (!getTableById(uiState.selectedTableId)) {
      uiState.selectedTableId = BUILTIN_TABLES[0].id;
    }
    uiState.isOpen = true;
    render();
  }

  function close() {
    uiState.isOpen = false;
    render();
  }

  function getCategories(tables) {
    var seen = { Todas: true };
    var list = ['Todas'];
    for (var i = 0; i < tables.length; i++) {
      var cat = tables[i].category || 'Geral';
      if (!seen[cat]) {
        seen[cat] = true;
        list.push(cat);
      }
    }
    return list;
  }

  function renderResultCard(rollResult, isDm) {
    if (!rollResult || !rollResult.entry) {
      return '' +
        '<div class="entry-card" style="text-align:center; padding:14px;">' +
          '<span class="muted">Clique em <strong>&#127922; Rolar Tabela</strong> para gerar um resultado aleatório.</span>' +
        '</div>';
    }
    var entry = rollResult.entry;
    var encHtml = '';
    if (entry.encounter) {
      var enc = entry.encounter;
      encHtml = '' +
        '<div class="row-wrap" style="margin-top:8px;">' +
          '<span class="badge badge-gold">' + utils.escapeHtml(enc.name) + '</span>' +
          '<span class="badge">PV ' + utils.escapeHtml(enc.hpMax) + '</span>' +
          '<span class="badge">CA ' + utils.escapeHtml(enc.ac) + '</span>' +
          '<span class="badge badge-danger">ND ' + utils.escapeHtml(enc.cr || '?') + '</span>' +
        '</div>' +
        (enc.notes ? '<div class="muted" style="margin-top:6px; font-size:12px;">' + utils.escapeHtml(enc.notes) + '</div>' : '');
    }
    var lootHtml = '';
    if (entry.lootItem) {
      lootHtml = '' +
        '<div class="row-wrap" style="margin-top:8px;">' +
          '<span class="badge badge-gold">Item: ' + utils.escapeHtml(entry.lootItem.name) + '</span>' +
          (entry.lootItem.tag ? '<span class="badge">' + utils.escapeHtml(entry.lootItem.tag) + '</span>' : '') +
        '</div>';
    }

    var actionsHtml = '<div class="row-wrap" style="margin-top:10px;">';
    if (entry.encounter && isDm) {
      actionsHtml += '<button type="button" class="btn btn-xs btn-primary" data-tbl-send-combat="1">&#9876; Enviar ao Combate</button>';
    }
    actionsHtml += '<button type="button" class="btn btn-xs btn-ghost" data-tbl-send-chat="1">&#128226; Enviar ao Chat</button>';
    if (isDm) {
      actionsHtml += '<button type="button" class="btn btn-xs btn-ghost" data-tbl-save-note="1">&#128221; Salvar nas Notas do DM</button>';
    }
    actionsHtml += '</div>';

    return '' +
      '<div class="entry-card" style="border-color:var(--accent-primary);">' +
        '<div class="row-between" style="margin-bottom:6px; flex-wrap:wrap;">' +
          '<strong>' + utils.escapeHtml(rollResult.tableName) + '</strong>' +
          '<span class="badge badge-gold">d' + rollResult.totalEntries + ' &rarr; #' + rollResult.rollNumber + '</span>' +
        '</div>' +
        '<div style="font-size:14px; line-height:1.45;">' + utils.escapeHtml(entry.text) + '</div>' +
        encHtml +
        lootHtml +
        actionsHtml +
      '</div>';
  }

  function renderCreateCustomForm() {
    return '' +
      '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:10px;">' +
        '<div class="row-between" style="margin-bottom:8px;">' +
          '<strong>Nova Tabela Personalizada do DM</strong>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-tbl-toggle-create="1">Fechar</button>' +
        '</div>' +
        '<div class="field-group">' +
          '<label class="field-label" for="tbl-custom-title">Título da Tabela</label>' +
          '<input id="tbl-custom-title" type="text" value="' + utils.escapeHtml(uiState.draftTitle) + '" placeholder="Ex: Rumores da Taverna do Corvo">' +
        '</div>' +
        '<div class="field-group">' +
          '<label class="field-label" for="tbl-custom-entries">Entradas (uma por linha)</label>' +
          '<textarea id="tbl-custom-entries" placeholder="Linha 1&#10;Linha 2&#10;Linha 3" style="min-height:84px;">' + utils.escapeHtml(uiState.draftEntries) + '</textarea>' +
        '</div>' +
        '<div class="row-wrap" style="justify-content:flex-end;">' +
          '<button type="button" class="btn btn-sm btn-primary" data-tbl-save-custom="1">Salvar Tabela</button>' +
        '</div>' +
      '</div>';
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'tables') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'tables');
    var isDm = isDmRole();
    var allTables = getAllTables();
    var categories = getCategories(allTables);
    var catExists = false;
    var i;
    for (i = 0; i < categories.length; i++) {
      if (categories[i] === uiState.category) {
        catExists = true;
        break;
      }
    }
    if (!catExists) uiState.category = 'Todas';

    var filteredTables = [];
    for (i = 0; i < allTables.length; i++) {
      if (uiState.category === 'Todas' || allTables[i].category === uiState.category) {
        filteredTables.push(allTables[i]);
      }
    }

    var activeTable = getTableById(uiState.selectedTableId);
    if (!activeTable && filteredTables.length > 0) {
      activeTable = filteredTables[0];
      uiState.selectedTableId = activeTable.id;
    } else if (!activeTable && allTables.length > 0) {
      activeTable = allTables[0];
      uiState.selectedTableId = activeTable.id;
    }

    var catBtnsHtml = '';
    for (i = 0; i < categories.length; i++) {
      var c = categories[i];
      catBtnsHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.category === c ? 'is-active' : '') + '" data-tbl-cat="' + utils.escapeHtml(c) + '">' + utils.escapeHtml(c) + '</button>';
    }

    var tableListHtml = '';
    for (i = 0; i < filteredTables.length; i++) {
      var tbl = filteredTables[i];
      var isSel = activeTable && tbl.id === activeTable.id;
      tableListHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (isSel ? 'is-active' : '') + '" data-tbl-select="' + utils.escapeHtml(tbl.id) + '">' +
        utils.escapeHtml(tbl.name) + ' (' + tbl.entries.length + ')' +
      '</button>';
    }

    var speciesHtml = '';
    if (activeTable && activeTable.id === 'nomes_especie') {
      speciesHtml += '<div class="row-wrap" style="margin-bottom:8px;">' +
        '<span class="muted" style="font-size:12px;">Espécie:</span>' +
        '<button type="button" class="btn btn-xs btn-ghost ' + (!uiState.speciesFilter ? 'is-active' : '') + '" data-tbl-species="">Todas</button>';
      for (i = 0; i < SPECIES_LIST.length; i++) {
        var sp = SPECIES_LIST[i];
        speciesHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.speciesFilter === sp ? 'is-active' : '') + '" data-tbl-species="' + utils.escapeHtml(sp) + '">' + utils.escapeHtml(sp) + '</button>';
      }
      speciesHtml += '</div>';
    }

    var entriesPreviewHtml = '';
    if (activeTable && uiState.showEntries) {
      entriesPreviewHtml += '<div class="compendium-results" style="margin-top:8px; max-height:220px;">';
      for (i = 0; i < activeTable.entries.length; i++) {
        var ent = activeTable.entries[i];
        var isHit = uiState.lastRoll && uiState.lastRoll.tableId === activeTable.id && uiState.lastRoll.entry && uiState.lastRoll.entry.text === ent.text;
        entriesPreviewHtml += '<div class="entry-card" style="padding:6px 8px; margin-bottom:5px;' + (isHit ? ' border-color:var(--accent-primary);' : '') + '">' +
          '<span class="badge" style="margin-right:6px;">' + (i + 1) + '</span>' +
          '<span style="font-size:12px;">' + utils.escapeHtml(ent.text) + '</span>' +
        '</div>';
      }
      entriesPreviewHtml += '</div>';
    }

    var historyHtml = '';
    if (uiState.history.length > 1) {
      historyHtml += '<div style="margin-top:10px;"><div class="muted" style="font-size:12px; margin-bottom:4px;">Rolagens recentes nesta sessão:</div>';
      for (i = 1; i < Math.min(4, uiState.history.length); i++) {
        var h = uiState.history[i];
        historyHtml += '<div class="muted" style="font-size:12px; padding:3px 0; border-top:1px solid var(--border-color);">' +
          '<strong>' + utils.escapeHtml(h.tableName) + ' #' + h.rollNumber + ':</strong> ' + utils.escapeHtml(h.entry.text) +
        '</div>';
      }
      historyHtml += '</div>';
    }

    var activeHeaderActions = '';
    if (activeTable) {
      activeHeaderActions = '' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:8px;">' +
          '<div>' +
            '<strong>' + utils.escapeHtml(activeTable.name) + '</strong> ' +
            '<span class="badge">' + utils.escapeHtml(activeTable.category) + '</span> ' +
            '<span class="badge">d' + activeTable.entries.length + '</span>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-xs btn-ghost" data-tbl-toggle-entries="1">' + (uiState.showEntries ? 'Ocultar Lista' : 'Ver Entradas') + '</button>' +
            (activeTable.isCustom && isDm ? '<button type="button" class="btn btn-xs btn-danger" data-tbl-delete="' + utils.escapeHtml(activeTable.id) + '">Excluir</button>' : '') +
            '<button type="button" class="btn btn-sm btn-primary" data-tbl-roll="1">&#127922; Rolar Tabela</button>' +
          '</div>' +
        '</div>';
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Tabelas Aleatórias 5.5e">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#127922; Tabelas Aleatórias &amp; Geradores 5.5e</h3>' +
            '<div class="row-wrap">' +
              (isDm ? '<button type="button" class="btn btn-xs btn-ghost" data-tbl-toggle-create="1">+ Nova Tabela</button>' : '') +
              '<button type="button" class="btn btn-xs btn-ghost" data-tbl-close="1">&#10005;</button>' +
            '</div>' +
          '</div>' +
          (isDm && uiState.showCreateForm ? renderCreateCustomForm() : '') +
          '<div class="row-wrap" style="margin-bottom:8px;">' + catBtnsHtml + '</div>' +
          '<div class="row-wrap" style="margin-bottom:10px;">' + tableListHtml + '</div>' +
          '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:10px;">' +
            activeHeaderActions +
            speciesHtml +
            renderResultCard(uiState.lastRoll, isDm) +
            entriesPreviewHtml +
            historyHtml +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function triggerRoll() {
    var activeTable = getTableById(uiState.selectedTableId);
    if (!activeTable) return null;
    var opts = {};
    if (activeTable.id === 'nomes_especie' && uiState.speciesFilter) {
      opts.species = uiState.speciesFilter;
    }
    var result = rollTable(activeTable, opts);
    if (!result) return null;
    uiState.lastRoll = result;
    uiState.history.unshift(result);
    if (uiState.history.length > 8) {
      uiState.history = uiState.history.slice(0, 8);
    }
    if (DND.sound && typeof DND.sound.playAuto === 'function') {
      DND.sound.playAuto('dice');
    }
    render();
    return result;
  }

  function bindEvents() {
    if (typeof document === 'undefined' || eventsBound) return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    eventsBound = true;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'tables') return;

      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }

      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-tbl-close')) {
        close();
        return;
      }

      var cat = t.getAttribute('data-tbl-cat');
      if (cat !== null) {
        uiState.category = cat;
        render();
        return;
      }

      var selId = t.getAttribute('data-tbl-select');
      if (selId) {
        uiState.selectedTableId = selId;
        uiState.speciesFilter = '';
        render();
        return;
      }

      var spVal = t.getAttribute('data-tbl-species');
      if (spVal !== null) {
        uiState.speciesFilter = spVal;
        triggerRoll();
        return;
      }

      if (t.getAttribute('data-tbl-roll')) {
        triggerRoll();
        return;
      }

      if (t.getAttribute('data-tbl-toggle-entries')) {
        uiState.showEntries = !uiState.showEntries;
        render();
        return;
      }

      if (t.getAttribute('data-tbl-toggle-create')) {
        if (!isDmRole()) return;
        uiState.showCreateForm = !uiState.showCreateForm;
        render();
        return;
      }

      if (t.getAttribute('data-tbl-save-custom')) {
        if (!isDmRole()) return;
        var titleEl = document.getElementById('tbl-custom-title');
        var entriesEl = document.getElementById('tbl-custom-entries');
        var titleVal = titleEl ? titleEl.value : uiState.draftTitle;
        var entriesVal = entriesEl ? entriesEl.value : uiState.draftEntries;
        var res = addCustomTable(titleVal, entriesVal, 'Personalizada');
        if (res.error) {
          utils.showToast(res.error);
          return;
        }
        uiState.draftTitle = '';
        uiState.draftEntries = '';
        uiState.showCreateForm = false;
        uiState.selectedTableId = res.table.id;
        uiState.category = 'Todas';
        utils.showToast('Tabela "' + res.table.name + '" salva!');
        render();
        return;
      }

      var delId = t.getAttribute('data-tbl-delete');
      if (delId) {
        if (!isDmRole()) return;
        if (deleteCustomTable(delId)) {
          if (uiState.selectedTableId === delId) {
            uiState.selectedTableId = BUILTIN_TABLES[0].id;
          }
          if (uiState.lastRoll && uiState.lastRoll.tableId === delId) {
            uiState.lastRoll = null;
          }
          utils.showToast('Tabela personalizada removida.');
          render();
        }
        return;
      }

      if (t.getAttribute('data-tbl-send-combat')) {
        if (uiState.lastRoll && uiState.lastRoll.entry && uiState.lastRoll.entry.encounter) {
          sendEncounterToCombat(uiState.lastRoll.entry.encounter);
        }
        return;
      }

      if (t.getAttribute('data-tbl-send-chat')) {
        if (uiState.lastRoll) {
          sendRollToChat(uiState.lastRoll);
        }
        return;
      }

      if (t.getAttribute('data-tbl-save-note')) {
        if (uiState.lastRoll) {
          saveRollToDmNotes(uiState.lastRoll);
        }
      }
    });

    rootEl.addEventListener('input', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'tables') return;
      if (ev.target && ev.target.id === 'tbl-custom-title') {
        uiState.draftTitle = ev.target.value;
      } else if (ev.target && ev.target.id === 'tbl-custom-entries') {
        uiState.draftEntries = ev.target.value;
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (!uiState.isOpen) return;
      if (rootEl.getAttribute('data-owner') !== 'tables') return;
      if (ev.key === 'Escape' || ev.keyCode === 27) {
        close();
      }
    });
  }

  DND.uiTables = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    rollTable: rollTable,
    BUILTIN_TABLES: BUILTIN_TABLES,
    getAllTables: getAllTables,
    getTableById: getTableById,
    loadCustomTables: loadCustomTables,
    saveCustomTables: saveCustomTables,
    addCustomTable: addCustomTable,
    deleteCustomTable: deleteCustomTable,
    buildCombatEntryFromEncounter: buildCombatEntryFromEncounter,
    sendEncounterToCombat: sendEncounterToCombat,
    sendRollToChat: sendRollToChat,
    saveRollToDmNotes: saveRollToDmNotes
  };
})(typeof window !== 'undefined' ? window : global);
