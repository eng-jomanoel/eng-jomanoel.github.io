/* ==========================================================================
   Grimorio Offline D&D 5.5e (PT-BR) & Rolador de Upcast
   Compativel com Safari 12.1 / iOS 12 e Node para testes
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var SPELL_CLASSES = [
    'Bardo',
    'Bruxo',
    'Clérigo',
    'Druida',
    'Feiticeiro',
    'Mago',
    'Paladino',
    'Patrulheiro'
  ];

  var SPELL_SCHOOLS = [
    'Abjuração',
    'Adivinhação',
    'Conjuração',
    'Encantamento',
    'Evocação',
    'Ilusão',
    'Necromancia',
    'Transmutação'
  ];

  var SPELLS_55E = [
    /* ===================== TRUQUES (NIVEL 0) ===================== */
    {
      id: 'raio_de_fogo',
      name: 'Raio de Fogo',
      level: 0,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: '36 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Feiticeiro', 'Mago'],
      formula: '1d10',
      upcastPerLevel: '',
      rollKind: 'damage',
      saveAb: '',
      desc: 'Dispara um feixe de fogo com ataque mágico à distância, causando 1d10 de dano de fogo. Objetos inflamáveis não vestidos incendeiam. Escala por nível do personagem: 2d10 (5º), 3d10 (11º), 4d10 (17º).'
    },
    {
      id: 'chama_sagrada',
      name: 'Chama Sagrada',
      level: 0,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: '18 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Clérigo'],
      formula: '1d8',
      upcastPerLevel: '',
      rollKind: 'damage',
      saveAb: 'des',
      desc: 'Radiação flamejante desce sobre uma criatura visível. Falha na salvaguarda de Destreza causa 1d8 de dano radiante (ignora cobertura parcial e três quartos). Escala: 2d8 (5º), 3d8 (11º), 4d8 (17º).'
    },
    {
      id: 'rajada_mistica',
      name: 'Rajada Mística',
      level: 0,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: '36 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bruxo'],
      formula: '1d10',
      upcastPerLevel: '',
      rollKind: 'damage',
      saveAb: '',
      desc: 'Feixe de energia crepitante com ataque mágico à distância causando 1d10 de dano de energia. Cria feixes adicionais nos níveis 5 (2 feixes), 11 (3 feixes) e 17 (4 feixes).'
    },
    {
      id: 'orientacao',
      name: 'Orientação',
      level: 0,
      school: 'Adivinhação',
      castingTime: '1 Ação',
      range: 'Toque',
      duration: 'Até 1 minuto',
      concentration: true,
      ritual: false,
      classes: ['Clérigo', 'Druida'],
      formula: '1d4',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Toque uma criatura voluntária e escolha uma perícia. Até o fim da magia, o alvo adiciona 1d4 a qualquer teste de atributo usando a perícia escolhida.'
    },
    {
      id: 'maos_magicas',
      name: 'Mãos Mágicas',
      level: 0,
      school: 'Conjuração',
      castingTime: '1 Ação',
      range: '9 m',
      duration: '1 minuto',
      concentration: false,
      ritual: false,
      classes: ['Bardo', 'Bruxo', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Cria uma mão espectral flutuante capaz de manipular objetos, abrir portas destrancadas ou carregar até 5 kg. Não pode atacar nem ativar itens mágicos.'
    },
    {
      id: 'raio_de_gelo',
      name: 'Raio de Gelo',
      level: 0,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: '18 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Feiticeiro', 'Mago'],
      formula: '1d8',
      upcastPerLevel: '',
      rollKind: 'damage',
      saveAb: '',
      desc: 'Raio gélido com ataque mágico à distância que causa 1d8 de dano de frio e reduz o deslocamento do alvo em 3 m até o início do seu próximo turno. Escala: 2d8 (5º), 3d8 (11º), 4d8 (17º).'
    },
    {
      id: 'zombaria_perversa',
      name: 'Zombaria Perversa',
      level: 0,
      school: 'Encantamento',
      castingTime: '1 Ação',
      range: '18 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bardo'],
      formula: '1d6',
      upcastPerLevel: '',
      rollKind: 'damage',
      saveAb: 'sab',
      desc: 'Insulto encantado contra criatura que possa ouvi-lo. Falha na salvaguarda de Sabedoria causa 1d6 de dano psíquico (5.5e) e impõe Desvantagem na próxima jogada de ataque do alvo.'
    },

    /* ===================== 1o CIRCULO ===================== */
    {
      id: 'escudo_arcano',
      name: 'Escudo Arcano',
      level: 1,
      school: 'Abjuração',
      castingTime: '1 Reação',
      range: 'Pessoal',
      duration: '1 rodada',
      concentration: false,
      ritual: false,
      classes: ['Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Reação ao ser atingido por um ataque ou alvo de Mísseis Mágicos: recebe +5 na CA (incluindo contra o ataque desencadeador) e não sofre dano de Mísseis Mágicos até o início do seu próximo turno.'
    },
    {
      id: 'misseis_magicos',
      name: 'Mísseis Mágicos',
      level: 1,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: '36 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Feiticeiro', 'Mago'],
      formula: '3d4+3',
      upcastPerLevel: '1d4+1',
      rollKind: 'damage',
      saveAb: '',
      desc: 'Cria 3 dardos brilhantes de energia que acertam automaticamente alvos visíveis, cada um causando 1d4+1 de dano de energia. Em círculos superiores, cria +1 dardo (+1d4+1) por nível acima do 1º.'
    },
    {
      id: 'curar_ferimentos',
      name: 'Curar Ferimentos',
      level: 1,
      school: 'Abjuração',
      castingTime: '1 Ação',
      range: 'Toque',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bardo', 'Clérigo', 'Druida', 'Paladino', 'Patrulheiro'],
      formula: '2d8',
      upcastPerLevel: '2d8',
      rollKind: 'heal',
      saveAb: '',
      desc: 'Regra 5.5e: uma criatura tocada recupera 2d8 + modificador de atributo de conjuração em PV. Em círculos superiores, a cura aumenta em +2d8 por nível acima do 1º.'
    },
    {
      id: 'palavra_curativa',
      name: 'Palavra Curativa',
      level: 1,
      school: 'Abjuração',
      castingTime: '1 Ação Bônus',
      range: '18 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bardo', 'Clérigo', 'Druida'],
      formula: '2d4',
      upcastPerLevel: '2d4',
      rollKind: 'heal',
      saveAb: '',
      desc: 'Regra 5.5e: uma criatura visível ao alcance recupera 2d4 + modificador de conjuração em PV usando Ação Bônus. Em círculos superiores, a cura aumenta em +2d4 por nível acima do 1º.'
    },
    {
      id: 'bencao',
      name: 'Bênção',
      level: 1,
      school: 'Encantamento',
      castingTime: '1 Ação',
      range: '9 m',
      duration: 'Até 1 minuto',
      concentration: true,
      ritual: false,
      classes: ['Clérigo', 'Paladino'],
      formula: '1d4',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Abençoa até 3 criaturas ao alcance. Sempre que um alvo fizer uma jogada de ataque ou salvaguarda, adiciona 1d4 ao resultado. +1 alvo por nível de espaço acima do 1º.'
    },
    {
      id: 'marca_do_cacador',
      name: 'Marca do Caçador',
      level: 1,
      school: 'Adivinhação',
      castingTime: '1 Ação Bônus',
      range: '27 m',
      duration: 'Até 1 hora',
      concentration: true,
      ritual: false,
      classes: ['Patrulheiro'],
      formula: '1d6',
      upcastPerLevel: '',
      rollKind: 'damage',
      saveAb: '',
      desc: 'Marca uma criatura visível como presa: seus ataques causam +1d6 de dano de energia extra contra ela e você tem Vantagem em Percepção e Sobrevivência para rastreá-la. Pode mover a marca com Ação Bônus.'
    },
    {
      id: 'sono',
      name: 'Sono',
      level: 1,
      school: 'Encantamento',
      castingTime: '1 Ação',
      range: '18 m',
      duration: 'Até 1 minuto',
      concentration: true,
      ritual: false,
      classes: ['Bardo', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: 'sab',
      desc: 'Regra 5.5e: esfera de 1,5 m de raio. Criaturas na área fazem salvaguarda de Sabedoria ou ficam Incapacitadas; se falharem novamente no fim do próximo turno, ficam Inconscientes até sofrerem dano ou serem acordadas.'
    },
    {
      id: 'onda_trovejante',
      name: 'Onda Trovejante',
      level: 1,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: 'Pessoal (cubo 4,5 m)',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bardo', 'Druida', 'Feiticeiro', 'Mago'],
      formula: '2d8',
      upcastPerLevel: '1d8',
      rollKind: 'damage',
      saveAb: 'con',
      desc: 'Onda de força trovejante em cubo de 4,5 m. Salvaguarda de Constituição: falha sofre 2d8 de dano trovejante e é empurrada 3 m (sucesso: metade e não é empurrada). +1d8 por nível acima do 1º.'
    },
    {
      id: 'detectar_magia',
      name: 'Detectar Magia',
      level: 1,
      school: 'Adivinhação',
      castingTime: '1 Ação',
      range: 'Pessoal',
      duration: 'Até 10 minutos',
      concentration: true,
      ritual: true,
      classes: ['Bardo', 'Bruxo', 'Clérigo', 'Druida', 'Feiticeiro', 'Mago', 'Paladino', 'Patrulheiro'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Sente a presença de efeitos mágicos a até 9 m. Com uma ação, enxerga uma aura fraca em torno de criaturas ou objetos mágicos visíveis e identifica a escola de magia.'
    },
    {
      id: 'armadura_arcana',
      name: 'Armadura Arcana',
      level: 1,
      school: 'Abjuração',
      castingTime: '1 Ação',
      range: 'Toque',
      duration: '8 horas',
      concentration: false,
      ritual: false,
      classes: ['Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Toca uma criatura voluntária sem armadura. A CA base do alvo passa a ser 13 + modificador de Destreza por 8 horas ou até vestir armadura.'
    },
    {
      id: 'raio_guiador',
      name: 'Raio Guiador',
      level: 1,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: '36 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Clérigo'],
      formula: '4d6',
      upcastPerLevel: '1d6',
      rollKind: 'damage',
      saveAb: '',
      desc: 'Feixe de luz com ataque mágico à distância causando 4d6 de dano radiante. O alvo brilha e a próxima jogada de ataque contra ele até o fim do seu próximo turno tem Vantagem. +1d6 por nível acima do 1º.'
    },
    {
      id: 'identificacao',
      name: 'Identificação',
      level: 1,
      school: 'Adivinhação',
      castingTime: '1 Minuto',
      range: 'Toque',
      duration: 'Instantânea',
      concentration: false,
      ritual: true,
      classes: ['Bardo', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Examina um objeto tocado (requer pérola de 100 PO) revelando suas propriedades mágicas, cargas, exigência de sintonização e magias ativas sobre ele.'
    },
    {
      id: 'compreender_idiomas',
      name: 'Compreender Idiomas',
      level: 1,
      school: 'Adivinhação',
      castingTime: '1 Ação',
      range: 'Pessoal',
      duration: '1 hora',
      concentration: false,
      ritual: true,
      classes: ['Bardo', 'Bruxo', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Compreende o significado literal de qualquer idioma falado ou sinalizado que ouvir/ver, além de ler qualquer escrita tocada (1 página por minuto).'
    },

    /* ===================== 2o CIRCULO ===================== */
    {
      id: 'passos_nebulosos',
      name: 'Passos Nebulosos',
      level: 2,
      school: 'Conjuração',
      castingTime: '1 Ação Bônus',
      range: 'Pessoal',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bruxo', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Envolto brevemente em névoa prateada, você se teletransporta até 9 m para um espaço desocupado que consiga ver.'
    },
    {
      id: 'imobilizar_pessoa',
      name: 'Imobilizar Pessoa',
      level: 2,
      school: 'Encantamento',
      castingTime: '1 Ação',
      range: '18 m',
      duration: 'Até 1 minuto',
      concentration: true,
      ritual: false,
      classes: ['Bardo', 'Bruxo', 'Clérigo', 'Druida', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: 'sab',
      desc: 'Escolha um humanoide visível: falha na salvaguarda de Sabedoria deixa o alvo Paralisado. Ele repete o teste no fim de cada turno. +1 alvo por nível de espaço acima do 2º.'
    },
    {
      id: 'invisibilidade',
      name: 'Invisibilidade',
      level: 2,
      school: 'Ilusão',
      castingTime: '1 Ação',
      range: 'Toque',
      duration: 'Até 1 hora',
      concentration: true,
      ritual: false,
      classes: ['Bardo', 'Bruxo', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Uma criatura tocada fica com a condição Invisível junto do equipamento que carrega. Termina imediatamente se o alvo fizer um ataque, causar dano ou conjurar magia. +1 alvo por nível acima do 2º.'
    },
    {
      id: 'arma_espiritual',
      name: 'Arma Espiritual',
      level: 2,
      school: 'Evocação',
      castingTime: '1 Ação Bônus',
      range: '18 m',
      duration: 'Até 1 minuto',
      concentration: true,
      ritual: false,
      classes: ['Clérigo'],
      formula: '1d8',
      upcastPerLevel: '1d8',
      rollKind: 'damage',
      saveAb: '',
      desc: 'Regra 5.5e: cria arma espectral flutuante que faz um ataque mágico corpo a corpo causando 1d8 + modificador de conjuração de dano de energia. Ação Bônus move até 6 m e ataca novamente. +1d8 por nível acima do 2º.'
    },
    {
      id: 'teia',
      name: 'Teia',
      level: 2,
      school: 'Conjuração',
      castingTime: '1 Ação',
      range: '18 m',
      duration: 'Até 1 hora',
      concentration: true,
      ritual: false,
      classes: ['Feiticeiro', 'Mago'],
      formula: '2d4',
      upcastPerLevel: '',
      rollKind: 'damage',
      saveAb: 'des',
      desc: 'Preenche um cubo de 6 m com teias pegajosas (terreno difícil, levemente obscurecido). Salvaguarda de Destreza ou fica Impedido (teste de Atletismo para soltar). Teias incendiadas causam 2d4 de dano de fogo.'
    },
    {
      id: 'despedacar',
      name: 'Despedaçar',
      level: 2,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: '18 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bardo', 'Feiticeiro', 'Mago'],
      formula: '3d8',
      upcastPerLevel: '1d8',
      rollKind: 'damage',
      saveAb: 'con',
      desc: 'Ruído ensurdecedor explode em esfera de 3 m de raio. Salvaguarda de Constituição: falha sofre 3d8 de dano trovejante (sucesso: metade). Construtos têm Desvantagem no teste. +1d8 por nível acima do 2º.'
    },
    {
      id: 'restauracao_menor',
      name: 'Restauração Menor',
      level: 2,
      school: 'Abjuração',
      castingTime: '1 Ação Bônus',
      range: 'Toque',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bardo', 'Clérigo', 'Druida', 'Paladino', 'Patrulheiro'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'heal',
      saveAb: '',
      desc: 'Regra 5.5e (Ação Bônus): toca uma criatura e encerra uma condição que a afeta entre Cego, Surdo, Paralisado ou Envenenado.'
    },

    /* ===================== 3o CIRCULO ===================== */
    {
      id: 'bola_de_fogo',
      name: 'Bola de Fogo',
      level: 3,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: '45 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Feiticeiro', 'Mago'],
      formula: '8d6',
      upcastPerLevel: '1d6',
      rollKind: 'damage',
      saveAb: 'des',
      desc: 'Explosão flamejante em esfera de 6 m de raio que contorna esquinas. Salvaguarda de Destreza: falha sofre 8d6 de dano de fogo (sucesso: metade). +1d6 de dano por nível acima do 3º.'
    },
    {
      id: 'relampago',
      name: 'Relâmpago',
      level: 3,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: 'Pessoal (linha 30 m)',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Feiticeiro', 'Mago'],
      formula: '8d6',
      upcastPerLevel: '1d6',
      rollKind: 'damage',
      saveAb: 'des',
      desc: 'Dispara um raio elétrico em linha de 30 m de comprimento por 1,5 m de largura. Salvaguarda de Destreza: falha sofre 8d6 de dano elétrico (sucesso: metade). +1d6 por nível acima do 3º.'
    },
    {
      id: 'contramagica',
      name: 'Contramágica',
      level: 3,
      school: 'Abjuração',
      castingTime: '1 Reação',
      range: '18 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bruxo', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: 'con',
      desc: 'Regra 5.5e: reação ao ver criatura conjurando magia. O alvo faz salvaguarda de Constituição; se falhar, a magia se dissipa sem efeito (o espaço de magia gasto pelo alvo não é consumido).'
    },
    {
      id: 'dissipar_magia',
      name: 'Dissipar Magia',
      level: 3,
      school: 'Abjuração',
      castingTime: '1 Ação',
      range: '36 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bardo', 'Bruxo', 'Clérigo', 'Druida', 'Feiticeiro', 'Mago', 'Paladino', 'Patrulheiro'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Encerra automaticamente efeitos mágicos de 3º círculo ou menor no alvo escolhido. Para círculos maiores, faça um teste do atributo de conjuração contra CD 10 + nível da magia. Aumenta o limite automático com espaço superior.'
    },
    {
      id: 'voar',
      name: 'Voar',
      level: 3,
      school: 'Transmutação',
      castingTime: '1 Ação',
      range: 'Toque',
      duration: 'Até 10 minutos',
      concentration: true,
      ritual: false,
      classes: ['Bruxo', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Concede deslocamento de voo de 18 m a uma criatura voluntária tocada. Quando a magia termina, o alvo cai se ainda estiver no ar. +1 alvo por nível de espaço acima do 3º.'
    },
    {
      id: 'velocidade',
      name: 'Velocidade',
      level: 3,
      school: 'Transmutação',
      castingTime: '1 Ação',
      range: '9 m',
      duration: 'Até 1 minuto',
      concentration: true,
      ritual: false,
      classes: ['Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Dobra o deslocamento do alvo, dá +2 na CA, Vantagem em salvaguardas de Destreza e uma ação extra por turno (1 ataque, Disparada, Desengajar, Esconder ou Utilizar). Ao terminar, o alvo fica Incapacitado e com deslocamento 0 por 1 turno.'
    },
    {
      id: 'revivificar',
      name: 'Revivificar',
      level: 3,
      school: 'Necromancia',
      castingTime: '1 Ação',
      range: 'Toque',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Clérigo', 'Druida', 'Paladino', 'Patrulheiro'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'heal',
      saveAb: '',
      desc: 'Toca uma criatura morta há no máximo 1 minuto (consome diamantes no valor de 300 PO) e a traz de volta à vida com 1 PV. Não restaura partes amputadas nem morte por velhice.'
    },
    {
      id: 'espiritos_guardioes',
      name: 'Espíritos Guardiões',
      level: 3,
      school: 'Conjuração',
      castingTime: '1 Ação',
      range: 'Pessoal (emanação 4,5 m)',
      duration: 'Até 10 minutos',
      concentration: true,
      ritual: false,
      classes: ['Clérigo'],
      formula: '3d8',
      upcastPerLevel: '1d8',
      rollKind: 'damage',
      saveAb: 'sab',
      desc: 'Emanação de 4,5 m de espíritos protetores: reduz pela metade o deslocamento de inimigos. Quando um inimigo entra na área ou termina o turno nela (1x/turno), faz salvaguarda de Sabedoria ou sofre 3d8 radiante/necrótico (sucesso: metade). +1d8 por nível acima do 3º.'
    },
    {
      id: 'pequena_cabana_leomund',
      name: 'Pequena Cabana de Leomund',
      level: 3,
      school: 'Evocação',
      castingTime: '1 Minuto',
      range: 'Pessoal (emanação 3 m)',
      duration: '8 horas',
      concentration: false,
      ritual: true,
      classes: ['Bardo', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Ergue uma cúpula imóvel de força com 3 m de raio que abriga até 9 criaturas Médias ou menores, mantendo clima confortável e bloqueando ataques e magias externas.'
    },

    /* ===================== 4o CIRCULO ===================== */
    {
      id: 'porta_dimensional',
      name: 'Porta Dimensional',
      level: 4,
      school: 'Conjuração',
      castingTime: '1 Ação',
      range: '150 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bardo', 'Bruxo', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Teletransporta você e até uma criatura voluntária adjacente do seu tamanho ou menor para qualquer local ao alcance que você consiga ver, imaginar ou descrever por distância e direção.'
    },
    {
      id: 'polimorfia',
      name: 'Polimorfia',
      level: 4,
      school: 'Transmutação',
      castingTime: '1 Ação',
      range: '18 m',
      duration: 'Até 1 hora',
      concentration: true,
      ritual: false,
      classes: ['Bardo', 'Druida', 'Feiticeiro', 'Mago'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: 'sab',
      desc: 'Regra 5.5e: transforma uma criatura visível em uma Fera de ND igual ou menor ao nível/ND dela (alvo involuntário faz salvaguarda de Sabedoria). O alvo recebe PV temporários iguais aos PV da Fera.'
    },
    {
      id: 'muralha_de_fogo',
      name: 'Muralha de Fogo',
      level: 4,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: '36 m',
      duration: 'Até 1 minuto',
      concentration: true,
      ritual: false,
      classes: ['Druida', 'Feiticeiro', 'Mago'],
      formula: '5d8',
      upcastPerLevel: '1d8',
      rollKind: 'damage',
      saveAb: 'des',
      desc: 'Cria uma muralha opaca de chamas (até 18 m x 6 m ou anel de 6 m). Criaturas na área ao conjurar fazem salvaguarda de Destreza ou sofrem 5d8 de fogo (sucesso: metade); um lado irradia 5d8 a até 3 m. +1d8 por nível acima do 4º.'
    },
    {
      id: 'banimento',
      name: 'Banimento',
      level: 4,
      school: 'Abjuração',
      castingTime: '1 Ação',
      range: '9 m',
      duration: 'Até 1 minuto',
      concentration: true,
      ritual: false,
      classes: ['Bruxo', 'Clérigo', 'Feiticeiro', 'Mago', 'Paladino'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: 'car',
      desc: 'Envia uma criatura visível para outro plano caso falhe na salvaguarda de Carisma. Nativos do plano atual vão a um semiplano inofensivo (Incapacitados); extraplanares retornam ao plano natal (permanente se durar 1 minuto). +1 alvo acima do 4º.'
    },
    {
      id: 'escudo_de_fogo',
      name: 'Escudo de Fogo',
      level: 4,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: 'Pessoal',
      duration: '10 minutos',
      concentration: false,
      ritual: false,
      classes: ['Druida', 'Feiticeiro', 'Mago'],
      formula: '2d8',
      upcastPerLevel: '',
      rollKind: 'damage',
      saveAb: '',
      desc: 'Chamas cálidas ou gélidas envolvem seu corpo (sem Concentração): concede resistência a frio (escudo quente) ou fogo (escudo frio). Quem acertar você corpo a corpo a até 1,5 m sofre 2d8 de dano de fogo ou frio.'
    },

    /* ===================== 5o CIRCULO ===================== */
    {
      id: 'cone_de_frio',
      name: 'Cone de Frio',
      level: 5,
      school: 'Evocação',
      castingTime: '1 Ação',
      range: 'Pessoal (cone 18 m)',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Druida', 'Feiticeiro', 'Mago'],
      formula: '8d8',
      upcastPerLevel: '1d8',
      rollKind: 'damage',
      saveAb: 'con',
      desc: 'Rajada congelante em cone de 18 m. Criaturas na área fazem salvaguarda de Constituição: falha sofre 8d8 de dano de frio (sucesso: metade). Mortos pela magia viram estátuas de gelo. +1d8 por nível acima do 5º.'
    },
    {
      id: 'curar_ferimentos_em_massa',
      name: 'Curar Ferimentos em Massa',
      level: 5,
      school: 'Abjuração',
      castingTime: '1 Ação',
      range: '18 m',
      duration: 'Instantânea',
      concentration: false,
      ritual: false,
      classes: ['Bardo', 'Clérigo', 'Druida'],
      formula: '5d8',
      upcastPerLevel: '1d8',
      rollKind: 'heal',
      saveAb: '',
      desc: 'Regra 5.5e: onda curativa em esfera de 9 m de raio. Até 6 criaturas escolhidas recuperam 5d8 + modificador de conjuração em PV. +1d8 de cura por nível de espaço acima do 5º.'
    },
    {
      id: 'passo_distante',
      name: 'Passo Distante',
      level: 5,
      school: 'Conjuração',
      castingTime: '1 Ação Bônus',
      range: 'Pessoal',
      duration: 'Até 1 minuto',
      concentration: true,
      ritual: false,
      classes: ['Bruxo', 'Feiticeiro', 'Mago', 'Patrulheiro'],
      formula: '',
      upcastPerLevel: '',
      rollKind: 'utility',
      saveAb: '',
      desc: 'Teletransporta até 18 m para um espaço desocupado visível. Em cada turno seu antes do término da magia, pode gastar Ação Bônus para se teletransportar até 18 m novamente.'
    }
  ];

  var uiState = {
    isOpen: false,
    targetCharId: '',
    query: '',
    level: 'all',
    school: 'all',
    cls: 'all',
    onlyConc: false,
    onlyRitual: false,
    expandedId: '',
    upcastLevels: {}
  };

  var eventsBound = false;

  function normalizeText(str) {
    if (str === null || str === undefined) return '';
    var s = String(str).toLowerCase();
    if (typeof s.normalize === 'function') {
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    } else {
      s = s
        .replace(/[\u00e0\u00e1\u00e2\u00e3\u00e4]/g, 'a')
        .replace(/[\u00e8\u00e9\u00ea\u00eb]/g, 'e')
        .replace(/[\u00ec\u00ed\u00ee\u00ef]/g, 'i')
        .replace(/[\u00f2\u00f3\u00f4\u00f5\u00f6]/g, 'o')
        .replace(/[\u00f9\u00fa\u00fb\u00fc]/g, 'u')
        .replace(/\u00e7/g, 'c')
        .replace(/\u00f1/g, 'n');
    }
    return s.replace(/\s+/g, ' ').trim();
  }

  function splitTokens(normQuery) {
    if (!normQuery) return [];
    var parts = normQuery.split(' ');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      if (parts[i]) out.push(parts[i]);
    }
    return out;
  }

  function getSpellById(id) {
    for (var i = 0; i < SPELLS_55E.length; i++) {
      if (SPELLS_55E[i].id === id) return SPELLS_55E[i];
    }
    return null;
  }

  function filterSpells(query, opts) {
    var options = opts || {};
    var source = Array.isArray(options.spells) ? options.spells : SPELLS_55E;
    var normQuery = normalizeText(query);
    var tokens = splitTokens(normQuery);

    var levelOpt = options.level;
    var hasLevelFilter = levelOpt !== undefined && levelOpt !== null && levelOpt !== '' && levelOpt !== 'all';
    var targetLevel = hasLevelFilter ? utils.toInt(levelOpt, -1) : -1;

    var normSchool = (options.school && options.school !== 'all') ? normalizeText(options.school) : '';
    var normCls = (options.cls && options.cls !== 'all') ? normalizeText(options.cls) : '';
    var onlyConc = Boolean(options.onlyConc);
    var onlyRitual = Boolean(options.onlyRitual);

    var out = [];
    for (var i = 0; i < source.length; i++) {
      var sp = source[i];
      if (!sp) continue;

      if (hasLevelFilter && sp.level !== targetLevel) {
        continue;
      }
      if (onlyConc && !sp.concentration) {
        continue;
      }
      if (onlyRitual && !sp.ritual) {
        continue;
      }
      if (normSchool && normalizeText(sp.school) !== normSchool) {
        continue;
      }
      if (normCls) {
        var clsList = Array.isArray(sp.classes) ? sp.classes : [];
        var clsMatched = false;
        for (var c = 0; c < clsList.length; c++) {
          if (normalizeText(clsList[c]) === normCls) {
            clsMatched = true;
            break;
          }
        }
        if (!clsMatched) continue;
      }

      if (normQuery) {
        var hayParts = [
          sp.name || '',
          sp.school || '',
          sp.desc || '',
          sp.castingTime || '',
          sp.range || '',
          Array.isArray(sp.classes) ? sp.classes.join(' ') : ''
        ];
        var hay = normalizeText(hayParts.join(' '));
        if (hay.indexOf(normQuery) === -1) {
          var allTokensOk = tokens.length > 0;
          for (var t = 0; t < tokens.length; t++) {
            if (hay.indexOf(tokens[t]) === -1) {
              allTokensOk = false;
              break;
            }
          }
          if (!allTokensOk) continue;
        }
      }

      out.push(sp);
    }

    return out;
  }

  function parseDiceExpressionTerms(expr) {
    var clean = String(expr || '').replace(/\s+/g, '').toLowerCase();
    if (!clean) return null;
    if (clean.charAt(0) !== '+' && clean.charAt(0) !== '-') {
      clean = '+' + clean;
    }
    var re = /([+-])((\d*)d(\d+)|(\d+))/g;
    var match;
    var consumed = 0;
    var terms = [];
    while ((match = re.exec(clean)) !== null) {
      if (match.index !== consumed) return null;
      consumed += match[0].length;
      var sign = match[1] === '-' ? -1 : 1;
      if (match[5] !== undefined) {
        terms.push({ kind: 'flat', value: sign * parseInt(match[5], 10) });
      } else {
        var count = match[3] ? parseInt(match[3], 10) : 1;
        var sides = parseInt(match[4], 10);
        if (count < 1 || sides < 2) return null;
        terms.push({ kind: 'die', count: sign * count, sides: sides });
      }
    }
    if (consumed !== clean.length || terms.length === 0) return null;
    return terms;
  }

  function computeUpcastFormula(spell, castLevel) {
    if (!spell || !spell.formula) return '';
    var baseFormula = String(spell.formula).replace(/\s+/g, '');
    if (!baseFormula) return '';

    var baseLvl = utils.toInt(spell.level, 0);
    var effLvl = (castLevel === undefined || castLevel === null || castLevel === '')
      ? baseLvl
      : utils.toInt(castLevel, baseLvl);

    if (baseLvl <= 0 || effLvl <= baseLvl || !spell.upcastPerLevel) {
      return baseFormula;
    }

    var extraLevels = effLvl - baseLvl;
    var baseTerms = parseDiceExpressionTerms(baseFormula);
    var upTerms = parseDiceExpressionTerms(spell.upcastPerLevel);
    if (!baseTerms || !upTerms) {
      return baseFormula;
    }

    var diceOrder = [];
    var diceMap = {};
    var flatTotal = 0;

    function addTerm(term, mult) {
      if (term.kind === 'flat') {
        flatTotal += term.value * mult;
      } else if (term.kind === 'die') {
        var key = String(term.sides);
        if (!Object.prototype.hasOwnProperty.call(diceMap, key)) {
          diceMap[key] = 0;
          diceOrder.push(term.sides);
        }
        diceMap[key] += term.count * mult;
      }
    }

    var i;
    for (i = 0; i < baseTerms.length; i++) {
      addTerm(baseTerms[i], 1);
    }
    for (i = 0; i < upTerms.length; i++) {
      addTerm(upTerms[i], extraLevels);
    }

    var out = '';
    for (i = 0; i < diceOrder.length; i++) {
      var sides = diceOrder[i];
      var count = diceMap[String(sides)];
      if (!count) continue;
      if (count > 0) {
        out += (out ? '+' : '') + String(count) + 'd' + String(sides);
      } else {
        out += '-' + String(Math.abs(count)) + 'd' + String(sides);
      }
    }

    if (flatTotal !== 0) {
      if (flatTotal > 0) {
        out += (out ? '+' : '') + String(flatTotal);
      } else {
        out += '-' + String(Math.abs(flatTotal));
      }
    }

    return out || baseFormula;
  }

  function hasSpellInCharacter(spell, charObj) {
    if (!spell || !charObj || !Array.isArray(charObj.features)) return false;
    var target = normalizeText(spell.name);
    for (var i = 0; i < charObj.features.length; i++) {
      var ft = charObj.features[i];
      if (ft && normalizeText(ft.name) === target) {
        return true;
      }
    }
    return false;
  }

  function addSpellToCharacter(spell, charObj) {
    if (!spell || !charObj) {
      return { added: false, duplicate: false, feature: null };
    }
    if (!Array.isArray(charObj.features)) {
      charObj.features = [];
    }

    var targetName = String(spell.name || '').trim();
    var targetNorm = normalizeText(targetName);
    for (var i = 0; i < charObj.features.length; i++) {
      var existing = charObj.features[i];
      if (existing && normalizeText(existing.name) === targetNorm) {
        return { added: false, duplicate: true, feature: existing };
      }
    }

    var lvlLabel = spell.level === 0 ? 'Truque' : ('Magia ' + spell.level + 'º Círculo');
    var cat = lvlLabel + (spell.school ? ' (' + spell.school + ')' : '');
    var meta = [];
    if (spell.castingTime) meta.push('Tempo: ' + spell.castingTime);
    if (spell.range) meta.push('Alcance: ' + spell.range);
    if (spell.duration) meta.push('Duração: ' + spell.duration);
    if (spell.concentration) meta.push('Concentração');
    if (spell.ritual) meta.push('Ritual');
    if (spell.formula) {
      meta.push('Fórmula: ' + spell.formula + (spell.upcastPerLevel ? ' (+' + spell.upcastPerLevel + '/nível)' : ''));
    }
    if (spell.saveAb) {
      meta.push('Salvaguarda: ' + String(spell.saveAb).toUpperCase());
    }

    var descText = (meta.length ? meta.join(' | ') + '\n' : '') + String(spell.desc || '');
    var feature = {
      id: utils.uid('feat'),
      name: targetName || 'Magia',
      category: cat,
      uses: 0,
      maxUses: 0,
      recharge: spell.level === 0 ? 'À Vontade' : ('Espaço ' + spell.level + '+'),
      description: descText
    };

    charObj.features.push(feature);
    charObj.updatedAt = Date.now();

    if (stateMod && typeof stateMod.save === 'function') {
      stateMod.save();
    }
    if (DND.sync && typeof DND.sync.publishCharacterUpdate === 'function') {
      DND.sync.publishCharacterUpdate(charObj.id, true);
    }
    if (stateMod && typeof stateMod.emit === 'function') {
      stateMod.emit('change', { source: 'spellbook_add', charId: charObj.id });
    }

    return { added: true, duplicate: false, feature: feature };
  }

  function resolveTargetCharId(preferredId) {
    if (!stateMod || !stateMod.data) return '';
    if (preferredId && stateMod.getCharacterById(preferredId)) {
      return preferredId;
    }
    var settings = stateMod.data.settings || {};
    var activeTab = settings.activeTab;
    if (activeTab && activeTab !== 'dm' && activeTab !== 'map' && stateMod.getCharacterById(activeTab)) {
      return activeTab;
    }
    if (settings.myCharId && stateMod.getCharacterById(settings.myCharId)) {
      return settings.myCharId;
    }
    var chars = Array.isArray(stateMod.data.characters) ? stateMod.data.characters : [];
    return chars[0] ? chars[0].id : '';
  }

  function getTargetCharacter() {
    var id = resolveTargetCharId(uiState.targetCharId);
    uiState.targetCharId = id;
    return (id && stateMod) ? stateMod.getCharacterById(id) : null;
  }

  function getCastLevelForSpell(spell) {
    if (!spell || spell.level <= 0) return 0;
    var saved = uiState.upcastLevels[spell.id];
    var lvl = saved !== undefined ? utils.toInt(saved, spell.level) : spell.level;
    return utils.clampNum(lvl, spell.level, 9);
  }

  function getSpellAbilityLabel(abKey) {
    if (!stateMod || !Array.isArray(stateMod.ABILITIES)) {
      return String(abKey || 'int').toUpperCase();
    }
    for (var i = 0; i < stateMod.ABILITIES.length; i++) {
      if (stateMod.ABILITIES[i].key === abKey) {
        return stateMod.ABILITIES[i].label;
      }
    }
    return String(abKey || 'int').toUpperCase();
  }

  function getRollFormulaForUi(spell, castLevel, ch) {
    var base = computeUpcastFormula(spell, castLevel);
    if (!base) return '';
    if (spell.rollKind === 'heal' && ch && stateMod) {
      var ab = stateMod.detectDefaultSpellAbility(ch);
      var score = ch.abilities && ch.abilities[ab] !== undefined ? ch.abilities[ab] : 10;
      var modVal = utils.mod(score);
      if (modVal > 0) {
        return base + '+' + String(modVal);
      }
      if (modVal < 0) {
        return base + String(modVal);
      }
    }
    return base;
  }

  function triggerSpellRoll(spell) {
    if (!spell || !spell.formula) return null;
    var ch = getTargetCharacter();
    var castLvl = getCastLevelForSpell(spell);
    var formula = getRollFormulaForUi(spell, castLvl, ch);
    if (!formula) return null;

    var lvlTag = spell.level === 0
      ? 'Truque'
      : (castLvl > spell.level ? (castLvl + 'º Cír. Upcast') : (spell.level + 'º Cír.'));
    var kindTag = spell.rollKind === 'heal' ? 'Cura' : (spell.rollKind === 'damage' ? 'Dano' : 'Efeito');
    var label = spell.name + ' (' + lvlTag + ' - ' + kindTag + ')';
    var rollerName = ch ? ch.name : '';

    if (DND.uiDice && typeof DND.uiDice.quickRoll === 'function') {
      return DND.uiDice.quickRoll(formula, label, rollerName);
    }
    if (DND.dice && typeof DND.dice.rollFormula === 'function') {
      var res = DND.dice.rollFormula(formula, { label: label, roller: rollerName || 'Mesa' });
      if (res && !res.error && stateMod && typeof stateMod.addDiceRoll === 'function') {
        stateMod.addDiceRoll(res);
      }
      return res;
    }
    return null;
  }

  function triggerSpellAttackRoll(ch, spellName) {
    if (!ch || !stateMod) return null;
    var atkBonus = stateMod.getSpellAttackBonus(ch);
    var formula = '1d20' + (atkBonus === 0 ? '' : (atkBonus > 0 ? '+' + atkBonus : String(atkBonus)));
    var label = spellName ? ('Ataque Mágico: ' + spellName) : 'Ataque Mágico';
    if (DND.uiDice && typeof DND.uiDice.quickRoll === 'function') {
      return DND.uiDice.quickRoll(formula, label, ch.name);
    }
    return null;
  }

  function setCharacterConcentration(spell, ch) {
    if (!spell || !ch) return false;
    ch.concentration = {
      active: true,
      spell: spell.name
    };
    ch.updatedAt = Date.now();
    if (stateMod && typeof stateMod.save === 'function') {
      stateMod.save();
    }
    if (DND.sync && typeof DND.sync.publishCharacterUpdate === 'function') {
      DND.sync.publishCharacterUpdate(ch.id, true);
    }
    if (stateMod && typeof stateMod.emit === 'function') {
      stateMod.emit('change', { source: 'spellbook_conc', charId: ch.id });
    }
    utils.showToast(ch.name + ' agora concentra em ' + spell.name + '!');
    return true;
  }

  function clearCharacterConcentration(ch) {
    if (!ch) return false;
    ch.concentration = { active: false, spell: '' };
    ch.updatedAt = Date.now();
    if (stateMod && typeof stateMod.save === 'function') {
      stateMod.save();
    }
    if (DND.sync && typeof DND.sync.publishCharacterUpdate === 'function') {
      DND.sync.publishCharacterUpdate(ch.id, true);
    }
    if (stateMod && typeof stateMod.emit === 'function') {
      stateMod.emit('change', { source: 'spellbook_conc_clear', charId: ch.id });
    }
    utils.showToast('Concentração encerrada em ' + ch.name + '.');
    return true;
  }

  function open(options) {
    var opts = (options && typeof options === 'object') ? options : {};
    if (opts.targetCharId) {
      uiState.targetCharId = opts.targetCharId;
    } else {
      uiState.targetCharId = resolveTargetCharId('');
    }
    if (opts.query !== undefined) uiState.query = String(opts.query || '');
    if (opts.level !== undefined) uiState.level = opts.level;
    if (opts.cls !== undefined) uiState.cls = opts.cls;
    if (opts.school !== undefined) uiState.school = opts.school;

    uiState.isOpen = true;
    render();
  }

  function close() {
    uiState.isOpen = false;
    render();
  }

  function renderSpellCardHtml(spell, ch, spellDc) {
    var castLvl = getCastLevelForSpell(spell);
    var upcastFormula = computeUpcastFormula(spell, castLvl);
    var rollFormula = getRollFormulaForUi(spell, castLvl, ch);
    var alreadyAdded = ch ? hasSpellInCharacter(spell, ch) : false;
    var isExpanded = uiState.expandedId === spell.id;
    var isConcHere = Boolean(ch && ch.concentration && ch.concentration.active && ch.concentration.spell === spell.name);

    var lvlBadge = spell.level === 0
      ? '<span class="badge badge-arcane">Truque</span>'
      : '<span class="badge badge-gold">' + spell.level + 'º Círculo</span>';

    var badgesHtml = lvlBadge + ' ' +
      '<span class="badge">' + utils.escapeHtml(spell.school) + '</span>';

    if (spell.concentration) {
      badgesHtml += ' <span class="badge badge-danger">Concentração</span>';
    }
    if (spell.ritual) {
      badgesHtml += ' <span class="badge badge-heal">Ritual</span>';
    }
    if (spell.saveAb) {
      var saveTxt = 'Salv. ' + String(spell.saveAb).toUpperCase();
      if (spellDc !== null) {
        saveTxt = 'CD ' + spellDc + ' ' + String(spell.saveAb).toUpperCase();
      }
      badgesHtml += ' <span class="badge badge-gold">' + utils.escapeHtml(saveTxt) + '</span>';
    }

    var upcastHtml = '';
    if (spell.level >= 1) {
      var optHtml = '';
      for (var lv = spell.level; lv <= 9; lv++) {
        var slotInfo = '';
        if (ch && ch.spellSlots && ch.spellSlots[String(lv)] && ch.spellSlots[String(lv)].max > 0) {
          var sl = ch.spellSlots[String(lv)];
          var rem = Math.max(0, utils.toInt(sl.max, 0) - utils.toInt(sl.used, 0));
          slotInfo = ' (' + rem + '/' + sl.max + ')';
        }
        var baseTag = lv === spell.level ? ' (Base)' : '';
        optHtml += '<option value="' + lv + '"' + (castLvl === lv ? ' selected' : '') + '>' +
          lv + 'º Cír.' + baseTag + slotInfo +
        '</option>';
      }
      upcastHtml = '' +
        '<label class="muted" style="font-size:12px; display:inline-flex; align-items:center;">' +
          '<span style="margin-right:4px;">Nível de Conjuração:</span>' +
          '<select data-sb-upcast="' + utils.escapeHtml(spell.id) + '" style="width:auto; min-width:112px; padding:3px 24px 3px 7px; font-size:13px; min-height:28px;">' +
            optHtml +
          '</select>' +
        '</label>';
    }

    var descFull = String(spell.desc || '');
    var descShown = isExpanded || descFull.length <= 150
      ? descFull
      : (descFull.slice(0, 147) + '...');

    var actionsHtml = '<div class="row-wrap" style="margin-top:8px;">';
    if (upcastHtml) {
      actionsHtml += upcastHtml;
    }
    if (rollFormula) {
      var rollBtnCls = spell.rollKind === 'heal' ? 'btn-heal' : (spell.rollKind === 'damage' ? 'btn-primary' : 'btn-arcane');
      actionsHtml += '<button type="button" class="btn btn-xs ' + rollBtnCls + '" data-sb-roll="' + utils.escapeHtml(spell.id) + '">' +
        '&#127922; Rolar ' + utils.escapeHtml(rollFormula) +
      '</button>';
    }
    actionsHtml += '<button type="button" class="btn btn-xs ' + (alreadyAdded ? 'btn-ghost is-active' : 'btn-ghost') + '" data-sb-add="' + utils.escapeHtml(spell.id) + '">' +
      (alreadyAdded ? '&#10003; Na Ficha' : '&#10133; Adicionar à Ficha') +
    '</button>';

    if (spell.concentration) {
      actionsHtml += '<button type="button" class="btn btn-xs ' + (isConcHere ? 'btn-danger' : 'btn-arcane') + '" data-sb-conc="' + utils.escapeHtml(spell.id) + '">' +
        '&#129504; ' + (isConcHere ? 'Concentrando' : 'Concentrar') +
      '</button>';
    }
    if (descFull.length > 150) {
      actionsHtml += '<button type="button" class="btn btn-xs btn-ghost" data-sb-expand="' + utils.escapeHtml(spell.id) + '">' +
        (isExpanded ? 'Ocultar' : 'Detalhes') +
      '</button>';
    }
    actionsHtml += '</div>';

    var upcastNote = '';
    if (spell.upcastPerLevel && castLvl > spell.level) {
      upcastNote = ' <span class="badge badge-arcane">Upcast: ' + utils.escapeHtml(upcastFormula) + '</span>';
    }

    return '' +
      '<div class="spell-card" data-sb-card="' + utils.escapeHtml(spell.id) + '">' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:4px;">' +
          '<div class="row-wrap">' +
            '<strong style="font-size:15px;">' + utils.escapeHtml(spell.name) + '</strong>' +
            badgesHtml +
            upcastNote +
          '</div>' +
        '</div>' +
        '<div class="muted" style="font-size:12px; margin-bottom:5px;">' +
          '<strong>Tempo:</strong> ' + utils.escapeHtml(spell.castingTime) +
          ' &bull; <strong>Alcance:</strong> ' + utils.escapeHtml(spell.range) +
          ' &bull; <strong>Duração:</strong> ' + utils.escapeHtml(spell.duration) +
          ' &bull; <strong>Classes:</strong> ' + utils.escapeHtml(spell.classes.join(', ')) +
        '</div>' +
        '<div style="font-size:13px; line-height:1.42;">' + utils.escapeHtml(descShown) + '</div>' +
        actionsHtml +
      '</div>';
  }

  function buildSpellListContent() {
    var ch = getTargetCharacter();
    var spellDc = (ch && stateMod) ? stateMod.getSpellSaveDc(ch) : null;
    var matches = filterSpells(uiState.query, {
      level: uiState.level,
      school: uiState.school,
      cls: uiState.cls,
      onlyConc: uiState.onlyConc,
      onlyRitual: uiState.onlyRitual
    });

    var countText = matches.length + ' de ' + SPELLS_55E.length + ' magias';
    if (matches.length === 0) {
      return {
        countText: countText,
        html: '<div class="entry-card" style="text-align:center; padding:16px;">' +
          '<span class="muted">Nenhuma magia encontrada com esses filtros.</span>' +
        '</div>'
      };
    }

    var html = '';
    for (var i = 0; i < matches.length; i++) {
      html += renderSpellCardHtml(matches[i], ch, spellDc);
    }
    return {
      countText: countText,
      html: html
    };
  }

  function renderSpellListOnly() {
    if (typeof document === 'undefined') return;
    var listEl = document.getElementById('spellbook-list-container');
    var countEl = document.getElementById('spellbook-count-badge');
    if (!listEl) return;

    var built = buildSpellListContent();
    if (countEl) {
      countEl.textContent = built.countText;
    }
    listEl.innerHTML = built.html;
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'spellbook') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'spellbook');

    var chars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters)) ? stateMod.data.characters : [];
    var ch = getTargetCharacter();

    var charOpts = '';
    var i;
    for (i = 0; i < chars.length; i++) {
      var c = chars[i];
      charOpts += '<option value="' + utils.escapeHtml(c.id) + '"' + (ch && ch.id === c.id ? ' selected' : '') + '>' +
        utils.escapeHtml(c.name) + ' (' + utils.escapeHtml(c.className || 'Aventureiro') + ' Nv ' + utils.toInt(c.level, 1) + ')' +
      '</option>';
    }

    var spellStatsHtml = '';
    if (ch && stateMod) {
      var abKey = stateMod.detectDefaultSpellAbility(ch);
      var abLabel = getSpellAbilityLabel(abKey);
      var spDc = stateMod.getSpellSaveDc(ch, abKey);
      var spAtk = stateMod.getSpellAttackBonus(ch, abKey);
      var concActive = Boolean(ch.concentration && ch.concentration.active && ch.concentration.spell);

      spellStatsHtml = '' +
        '<div class="row-wrap">' +
          '<span class="badge">Atributo: <strong>' + utils.escapeHtml(abLabel) + '</strong></span>' +
          '<span class="badge badge-gold">CD Magia: <strong>' + spDc + '</strong></span>' +
          '<button type="button" class="btn btn-xs btn-arcane" data-sb-roll-atk="1">&#127922; Ataque Mágico: ' + utils.escapeHtml(utils.formatMod(spAtk)) + '</button>' +
          (concActive
            ? '<span class="badge badge-danger">&#129504; Conc.: ' + utils.escapeHtml(ch.concentration.spell) + '</span>' +
              '<button type="button" class="btn btn-xs btn-ghost" data-sb-clear-conc="1">Encerrar</button>'
            : '') +
        '</div>';
    } else {
      spellStatsHtml = '<span class="muted">Nenhum personagem disponível na mesa.</span>';
    }

    var levelBtns = [
      { val: 'all', label: 'Todos' },
      { val: 0, label: 'Truques (0)' },
      { val: 1, label: '1º' },
      { val: 2, label: '2º' },
      { val: 3, label: '3º' },
      { val: 4, label: '4º' },
      { val: 5, label: '5º' }
    ];
    var lvlBtnsHtml = '';
    for (i = 0; i < levelBtns.length; i++) {
      var lb = levelBtns[i];
      var isAct = String(uiState.level) === String(lb.val);
      lvlBtnsHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (isAct ? 'is-active' : '') + '" data-sb-level="' + utils.escapeHtml(String(lb.val)) + '">' +
        utils.escapeHtml(lb.label) +
      '</button>';
    }

    var classOpts = '<option value="all">Todas as Classes</option>';
    for (i = 0; i < SPELL_CLASSES.length; i++) {
      var cl = SPELL_CLASSES[i];
      classOpts += '<option value="' + utils.escapeHtml(cl) + '"' + (uiState.cls === cl ? ' selected' : '') + '>' + utils.escapeHtml(cl) + '</option>';
    }

    var schoolOpts = '<option value="all">Todas as Escolas</option>';
    for (i = 0; i < SPELL_SCHOOLS.length; i++) {
      var sc = SPELL_SCHOOLS[i];
      schoolOpts += '<option value="' + utils.escapeHtml(sc) + '"' + (uiState.school === sc ? ' selected' : '') + '>' + utils.escapeHtml(sc) + '</option>';
    }

    var hasFilters = Boolean(uiState.query || uiState.level !== 'all' || uiState.cls !== 'all' || uiState.school !== 'all' || uiState.onlyConc || uiState.onlyRitual);
    var builtList = buildSpellListContent();

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Grimório 5.5e">' +
          '<div class="modal-header">' +
            '<div class="row-wrap">' +
              '<h3 class="card-title">&#128214; Grimório 5.5e (Offline PT-BR)</h3>' +
              '<span id="spellbook-count-badge" class="badge">' + utils.escapeHtml(builtList.countText) + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-sb-close="1">&#10005;</button>' +
          '</div>' +

          '<div class="spell-stats-strip" style="margin-bottom:10px;">' +
            '<div class="row-between" style="flex-wrap:wrap;">' +
              '<div class="row-wrap" style="flex:1 1 220px;">' +
                '<label class="muted" for="spellbook-target-char" style="font-size:12px;">Personagem:</label>' +
                (chars.length > 0
                  ? '<select id="spellbook-target-char" style="width:auto; min-width:190px; max-width:290px; padding:4px 26px 4px 8px; font-size:14px; min-height:32px;">' + charOpts + '</select>'
                  : '<span class="muted">Sem fichas</span>') +
              '</div>' +
              spellStatsHtml +
            '</div>' +
          '</div>' +

          '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:10px; padding:10px;">' +
            '<div class="row-wrap" style="margin-bottom:8px;">' +
              '<input id="spellbook-search-input" type="text" value="' + utils.escapeHtml(uiState.query) + '" placeholder="Buscar magia, efeito, escola ou classe..." style="flex:2 1 200px; min-width:160px;">' +
              '<select id="spellbook-class-select" style="flex:1 1 135px; min-width:130px;">' + classOpts + '</select>' +
              '<select id="spellbook-school-select" style="flex:1 1 135px; min-width:130px;">' + schoolOpts + '</select>' +
            '</div>' +
            '<div class="row-between" style="flex-wrap:wrap;">' +
              '<div class="row-wrap">' + lvlBtnsHtml + '</div>' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.onlyConc ? 'is-active' : '') + '" data-sb-toggle-conc="1">&#129504; Concentração</button>' +
                '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.onlyRitual ? 'is-active' : '') + '" data-sb-toggle-ritual="1">&#128367; Ritual</button>' +
                (hasFilters ? '<button type="button" class="btn btn-xs btn-ghost" data-sb-clear-filters="1">Limpar</button>' : '') +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div id="spellbook-list-container" class="compendium-results">' + builtList.html + '</div>' +
        '</div>' +
      '</div>';
  }

  function bindEvents() {
    if (typeof document === 'undefined' || eventsBound) return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    eventsBound = true;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'spellbook') return;

      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }

      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-sb-close')) {
        close();
        return;
      }

      if (t.getAttribute('data-sb-roll-atk')) {
        var chAtk = getTargetCharacter();
        if (chAtk) {
          triggerSpellAttackRoll(chAtk, '');
        }
        return;
      }

      if (t.getAttribute('data-sb-clear-conc')) {
        var chClr = getTargetCharacter();
        if (chClr) {
          clearCharacterConcentration(chClr);
          render();
        }
        return;
      }

      var lvlAttr = t.getAttribute('data-sb-level');
      if (lvlAttr !== null) {
        uiState.level = lvlAttr === 'all' ? 'all' : utils.toInt(lvlAttr, 0);
        render();
        return;
      }

      if (t.getAttribute('data-sb-toggle-conc')) {
        uiState.onlyConc = !uiState.onlyConc;
        render();
        return;
      }

      if (t.getAttribute('data-sb-toggle-ritual')) {
        uiState.onlyRitual = !uiState.onlyRitual;
        render();
        return;
      }

      if (t.getAttribute('data-sb-clear-filters')) {
        uiState.query = '';
        uiState.level = 'all';
        uiState.school = 'all';
        uiState.cls = 'all';
        uiState.onlyConc = false;
        uiState.onlyRitual = false;
        render();
        return;
      }

      var rollId = t.getAttribute('data-sb-roll');
      if (rollId) {
        var spRoll = getSpellById(rollId);
        if (spRoll) {
          triggerSpellRoll(spRoll);
        }
        return;
      }

      var addId = t.getAttribute('data-sb-add');
      if (addId) {
        var spAdd = getSpellById(addId);
        var chAdd = getTargetCharacter();
        if (!chAdd) {
          utils.showToast('Crie ou selecione um personagem primeiro.');
          return;
        }
        if (spAdd) {
          var addRes = addSpellToCharacter(spAdd, chAdd);
          if (addRes.duplicate) {
            utils.showToast(spAdd.name + ' já está na ficha de ' + chAdd.name + '.');
          } else if (addRes.added) {
            utils.showToast(spAdd.name + ' adicionada à ficha de ' + chAdd.name + '!');
            renderSpellListOnly();
          }
        }
        return;
      }

      var concId = t.getAttribute('data-sb-conc');
      if (concId) {
        var spConc = getSpellById(concId);
        var chConc = getTargetCharacter();
        if (!chConc) {
          utils.showToast('Crie ou selecione um personagem primeiro.');
          return;
        }
        if (spConc) {
          setCharacterConcentration(spConc, chConc);
          render();
        }
        return;
      }

      var expId = t.getAttribute('data-sb-expand');
      if (expId) {
        uiState.expandedId = uiState.expandedId === expId ? '' : expId;
        renderSpellListOnly();
      }
    });

    rootEl.addEventListener('input', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'spellbook') return;
      if (ev.target && ev.target.id === 'spellbook-search-input') {
        uiState.query = ev.target.value;
        renderSpellListOnly();
      }
    });

    rootEl.addEventListener('change', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'spellbook') return;
      if (!ev.target) return;

      if (ev.target.id === 'spellbook-target-char') {
        uiState.targetCharId = ev.target.value;
        render();
        return;
      }
      if (ev.target.id === 'spellbook-class-select') {
        uiState.cls = ev.target.value || 'all';
        render();
        return;
      }
      if (ev.target.id === 'spellbook-school-select') {
        uiState.school = ev.target.value || 'all';
        render();
        return;
      }
      var upSpellId = ev.target.getAttribute('data-sb-upcast');
      if (upSpellId) {
        uiState.upcastLevels[upSpellId] = utils.toInt(ev.target.value, 1);
        renderSpellListOnly();
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (!uiState.isOpen) return;
      if (rootEl.getAttribute('data-owner') !== 'spellbook') return;
      if (ev.key === 'Escape' || ev.keyCode === 27) {
        close();
      }
    });
  }

  DND.uiSpellbook = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    SPELLS_55E: SPELLS_55E,
    filterSpells: filterSpells,
    computeUpcastFormula: computeUpcastFormula,
    addSpellToCharacter: addSpellToCharacter
  };
})(typeof window !== 'undefined' ? window : global);
