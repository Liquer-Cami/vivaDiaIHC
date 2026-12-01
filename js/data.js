/* VivaDia — dados mockados (tudo fictício). Edite aqui para mudar a demonstração. */
window.VD = window.VD || {};

(function (VD) {
  /** Categorias de tarefa: ícone, rótulo e grupo do filtro da agenda */
  VD.CATEGORIES = {
    med:      { label: 'Medicamento',     icon: 'medication',      group: 'med' },
    consulta: { label: 'Consulta médica', icon: 'stethoscope', group: 'med' },
    food:     { label: 'Alimentação',     icon: 'nutrition',      group: 'food' },
    exercise: { label: 'Exercício',       icon: 'nordic_walking', group: 'exercise' },
    mind:     { label: 'Atividade Mental', icon: 'neurology',     group: 'mind' },
  };

  VD.USER = { name: 'Helena' };

  /** Lista de contatos de confiança — começa vazia; contatos reais são adicionados pelo usuário em Preferências */
  VD.CONTACTS = [];

  VD.MEDS = [
    { id: 'm1', name: 'Metformina 500mg', dose: '1 comprimido', form: 'Comprimido oral', instructions: ['Tomar com água após o café da manhã.', 'Caixa branca guardada na cozinha, ao lado do açucareiro.', 'Em caso de enjoo, avisar a família.'], stock: 18 },
    { id: 'm2', name: 'Losartana Potássica 50mg', dose: '1 comprimido', form: 'Comprimido oral', instructions: ['Tomar com meio copo de água após o almoço.', 'Caixa azul guardada na gaveta da cabeceira.', 'Em caso de tontura, sentar e acionar a família.'], stock: 12 },
    { id: 'm3', name: 'Vitamina D 2.000 UI', dose: '1 cápsula', form: 'Cápsula', instructions: ['Tomar antes do jantar.', 'Frasco guardado na prateleira da sala.'], stock: 25 },
  ];

  /**
   * Modelos de tarefas (recorrentes). days: null = todos os dias, ou lista de 0 (dom) a 6 (sáb).
   * date: tarefa de um dia só.
   */
  VD.templatesSeed = (todayIso) => [
    { id: 't1', time: '07:30', category: 'food', title: 'Café da manhã', desc: 'Café com leite, 2 torradas integrais e mamão.' },
    { id: 't2', time: '08:00', category: 'med', medId: 'm1', title: 'Medicamento da manhã', desc: 'Tomar 1 comprimido com água após o café.' },
    { id: 't3', time: '12:30', category: 'food', title: 'Almoço', desc: 'Arroz, feijão, frango grelhado e salada de legumes cozidos.' },
    { id: 't4', time: '14:00', category: 'med', medId: 'm2', title: 'Medicamento de pressão', desc: 'Tomar 1 comprimido com meio copo de água após o almoço.' },
    { id: 't5', time: '16:00', category: 'exercise', title: 'Caminhada guiada', desc: '20 minutos no jardim ou calçada plana, com tênis confortável.' },
    { id: 't6', time: '17:00', category: 'mind', activityId: 'memoria', title: 'Jogo de memória', desc: 'Jogo de 5 minutos no aplicativo. Sem pressa!' },
    { id: 't7', time: '19:00', category: 'med', medId: 'm3', title: 'Vitamina D', desc: 'Tomar 1 cápsula antes do jantar.' },
    { id: 't8', time: '19:30', category: 'food', title: 'Jantar leve', desc: 'Sopa de mandioquinha com legumes ou omelete simples.' },
    { id: 't9', time: '21:00', category: 'food', title: 'Chá calmante', desc: 'Infusão morna de camomila com melissa para dormir bem.' },
    { id: 't10', time: '15:00', category: 'consulta', date: VD.addDays(todayIso, 1), title: 'Dr. Eduardo (Cardiologista)', desc: 'Clínica São Marcos - Sala 204.', note: 'Levar os últimos exames de sangue impressos.' },
  ];

  /** Perguntas frequentes. {cg} vira o primeiro nome do familiar escolhido em Ajustes (não fica preso a uma pessoa). */
  VD.FAQ = [
    { icon: 'format_size', q: 'Como aumentar o tamanho da letra?', a: 'No topo direito de qualquer tela, toque no botão <b>A+</b> e as letras aumentam na hora. Também dá para escolher em <b>Ajustes</b>: toque no círculo com a sua inicial (e uma engrenagem) no topo, ou no botão <b>Ajustes</b> da tela Hoje.' },
    { icon: 'medication', q: 'Como avisar que já tomei meu medicamento?', a: 'Abra a aba <b>Medicamentos</b> no menu de baixo e toque no grande botão <b>JÁ TOMEI</b>. Se a opção estiver ligada em Ajustes, {cg} recebe a confirmação.' },
    { icon: 'add_circle', q: 'Como cadastrar um medicamento novo?', a: 'Na aba <b>Medicamentos</b>, toque em <b>Adicionar Medicamento</b>. Só o nome e um horário são obrigatórios. Os lembretes diários são criados sozinhos.' },
    { icon: 'event', q: 'Como criar um lembrete (consulta, água, caminhada)?', a: 'Na aba <b>Agenda</b>, toque em <b>Adicionar novo lembrete</b>, escolha o dia, a hora e o tipo. Depois toque em <b>Salvar lembrete</b>.' },
    { icon: 'snooze', q: 'Não posso fazer agora. Posso deixar para depois?', a: 'Sim. Toque em <b>ADIAR 10 min</b> e o app avisa de novo daqui a 10 minutos. Se mudar de ideia, toque em <b>Desfazer</b> no aviso que aparece.' },
    { icon: 'lock_reset', q: 'Esqueci minha senha. E agora?', a: 'Na tela de entrada, toque em <b>Esqueci / trocar minha senha</b>. Escreva o nome do seu perfil e o e-mail da conta, e crie uma senha nova.' },
    { icon: 'undo', q: 'Marquei sem querer. Como desfazer?', a: 'Logo depois de marcar, toque em <b>Desfazer</b> no aviso que aparece na tela. Se o aviso já sumiu, toque no item para abrir os detalhes e use o botão <b>Desfazer</b>.' },
    { icon: 'delete', q: 'Como remover um lembrete ou um medicamento?', a: 'Toque no item para abrir os detalhes e use o botão vermelho <b>Remover</b>. O app sempre pergunta antes de apagar.' },
    { icon: 'warning', q: 'Esqueci se tomei ou tenho dúvida na dose. O que faço?', a: 'Não tome outra dose por conta própria. Ligue para {cg} ou para o seu médico. Se estiver passando mal, ligue agora para o SAMU.', phone: { tel: '192', label: 'Ligar SAMU (192)' } },
  ];

  /** Texto lido em voz alta na tela de Ajuda — usa os contatos reais cadastrados pelo usuário (via store) */
  VD.audioGuide = (cg, contacts) => {
    const base = `Você está na Central de Ajuda do VivaDia. Primeiro, há um botão para avisar ${cg} de que você precisa de ajuda. Logo abaixo está o botão vermelho grande para ligar direto para o SAMU, número 192.`;
    if (!contacts || contacts.length === 0) return base + ' Você ainda não tem contatos de confiança cadastrados. Adicione-os em Ajustes, tocando no círculo com a sua inicial, no topo da tela.';
    return base + ` Depois estão os seus contatos de confiança: ${contacts.map((c) => `${c.name}, ${c.role}`).join('; ')}. Em cada um, toque em Ligar Agora para telefonar.`;
  };

  /* ---------- Atividades mentais ---------- */
  VD.ACTIVITIES = [
    { id: 'memoria', title: 'Jogo de memória', cat: 'Memória', icon: 'playing_cards', desc: 'Guarde imagens e encontre os pares no seu ritmo, exercitando o foco.', cta: 'Jogar Memória', strip: '🍓 🥝 🫐', minutes: 5 },
    { id: 'atencao', title: 'Atenção e Foco', cat: 'Atenção', icon: 'center_focus_strong', desc: 'Ache as 3 diferenças entre os dois jardins.', cta: 'Explorar Atenção', strip: '🌸 🍀 🐞', minutes: 5 },
    { id: 'palavras', title: 'Palavras', cat: 'Palavras', icon: 'match_word', desc: 'Caça-palavras fácil com letras grandes e temas do dia a dia.', cta: 'Explorar Palavras', strip: 'C H Á', minutes: 5 },
    { id: 'raciocinio', title: 'Raciocínio', cat: 'Raciocínio', icon: 'emoji_objects', desc: 'Sequências lógicas e charadas divertidas do cotidiano.', cta: 'Explorar Raciocínio', strip: '3 · 6 · 9 · ?', minutes: 5 },
  ];

  VD.MEMORY_EMOJIS = ['🍓', '🥝', '🫐', '🍑', '🌸', '🍀'];
  VD.ATTENTION_POOL = ['🌻', '🌷', '🌼', '🌳', '🦋', '🐝', '🍄', '🌿'];
  VD.WORDSEARCH = {
    size: 6,
    // [palavra, linha, coluna, passo na linha, passo na coluna]
    words: [['FLOR', 0, 0, 0, 1], ['SOL', 2, 1, 0, 1], ['CAFE', 0, 5, 1, 0], ['LUA', 5, 0, 0, 1]],
    filler: 'MPTDNRBGVHIEUAOSCMLRTNPDEG',
  };
  VD.RIDDLES = [
    { q: 'Qual número continua a sequência?  2 · 4 · 6 · ?', opts: ['7', '8', '9'], a: 1, hint: 'Vai de dois em dois.' },
    { q: 'Manhã, tarde, … O que vem depois?', opts: ['Almoço', 'Noite', 'Ontem'], a: 1, hint: 'Pense nas partes do dia.' },
    { q: 'Qual destes NÃO é uma fruta?', opts: ['Banana', 'Cadeira', 'Uva'], a: 1, hint: 'Uma delas não se come.' },
    { q: 'Qual número falta?  10 · 20 · ? · 40', opts: ['25', '30', '35'], a: 1, hint: 'Vai de dez em dez.' },
    { q: 'O que usamos para ver as horas?', opts: ['Relógio', 'Escova', 'Colher'], a: 0, hint: 'Ele tem ponteiros.' },
  ];

})(window.VD);