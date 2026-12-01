/* VivaDia — estado da aplicação (mock). Persiste no localStorage do navegador. */
(function (VD) {
  let KEY = null;        // chave do usuário logado (null = visitante/ninguém)
  let guest = false;     // visitante: dados de exemplo só na memória, somente leitura
  const DEFAULT_SETTINGS = { bigAlert: true, loudSound: true, notifyFamily: true, fontSize: 'large', caregiverId: null };
  const FONT_STEPS = ['standard', 'large', 'xlarge'];
  let state;
  const subs = [];

  /* ---------- seed ---------- */
  function applies(t, d) {
    if (t.date) return t.date === d;
    if (t.startDate && d < t.startDate) return false;
    if (t.days && !t.days.includes(VD.weekday(d))) return false;
    return true;
  }

  function seed() {
    const td = VD.today();
    const templates = VD.templatesSeed(td);
    const status = {};
    // histórico: últimos 7 dias já feitos (com uma falha de Vitamina D, para o histórico ficar real)
    for (let i = -7; i <= -1; i++) {
      const d = VD.addDays(td, i);
      templates.forEach((t) => {
        if (!applies(t, d)) return;
        if (t.id === 't7' && i === -2) return;
        status[`${t.id}@${d}`] = { status: 'done', doneAt: VD.addMinutes(t.time, 3 + ((i * 7 + 14) % 9)) };
      });
    }
    // hoje: tudo que já passou do horário "já foi feito" para a demonstração ficar viva
    const now = VD.nowTime();
    templates.forEach((t) => {
      if (applies(t, td) && VD.toMin(t.time) < VD.toMin(now) - 90) {
        status[`${t.id}@${td}`] = { status: 'done', doneAt: VD.addMinutes(t.time, 4) };
      }
    });
    // jogos: a tarefa de atividade mental de hoje fica pendente (para a pessoa jogar)
    templates.filter((t) => t.category === 'mind').forEach((t) => { delete status[`${t.id}@${td}`]; });
    return {
      v: 1,
      templates,
      meds: JSON.parse(JSON.stringify(VD.MEDS)),
      status,
      settings: { ...DEFAULT_SETTINGS },
      activityLog: [],
      familyLog: [],
      deletedTemplates: [],
      extraContacts: [],
    };
  }

  function load() {
    if (!KEY) return seed();
    try {
      const raw = VD.local.get(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.v === 1) {
          // contas antigas sem o registro de exclusões: devolve a tarefa do jogo do dia
          if (!(s.templates || []).some((t) => t.id === 't6') && !(s.deletedTemplates || []).includes('t6')) {
            const t6 = VD.templatesSeed(VD.today()).find((t) => t.id === 't6');
            if (t6) s.templates.push(t6);
          }
          // o jogo de memória foi removido: lembretes antigos dele passam para Atenção e Foco
          s.templates.forEach((t) => { if (t.activityId === 'memoria') { t.activityId = 'atencao'; if (/mem[oó]ria/i.test(t.title || '')) t.title = 'Atenção e Foco'; } });
          s.deletedTemplates = s.deletedTemplates || [];
          s.extraContacts = s.extraContacts || [];
          if (s.settings) {
            if (s.extraContacts.length > 0) {
              if (!s.extraContacts.some((c) => c.id === s.settings.caregiverId)) {
                s.settings.caregiverId = s.extraContacts[0].id;
              }
            } else {
              s.settings.caregiverId = null;
            }
          }
          // contas antigas: títulos que ficaram em minúscula ("medicamento da manhã") passam a começar com maiúscula
          s.templates.forEach((t) => { if (/^medicamento\b/.test(t.title || '')) t.title = VD.capital(t.title); });
          return s;
        }
      }
    } catch (e) { /* ignora: segue com dados novos */ }
    return seed();
  }
  function save() { if (!KEY) return; VD.local.set(KEY, JSON.stringify(state)); }
  function commit() { save(); subs.forEach((fn) => fn()); }

  state = seed();

  /* ---------- leitura ---------- */
  const S = {
    get state() { return state; },
    get settings() { return state.settings; },
    get guest() { return guest; },
    /** Troca o "dono" dos dados: usuário (persistente) ou visitante (memória, só leitura) */
    attach(mode, userId) {
      guest = mode === 'guest';
      KEY = mode === 'user' ? `vivadia:data:${userId}` : null;
      state = mode === 'none' ? seed() : load();
    },
    subscribe(fn) { subs.push(fn); },
    med: (id) => state.meds.find((m) => m.id === id),
    contact: (id) => (state.extraContacts || []).find((c) => c.id === id),
    get caregiver() { return S.contact(state.settings.caregiverId) || (state.extraContacts || [])[0] || null; },
    template: (id) => state.templates.find((t) => t.id === id),
    get extraContacts() { return state.extraContacts || []; },

    /** Tarefas de um dia, já com o status e horário efetivo (adiamentos) */
    dayTasks(d) {
      return state.templates
        .filter((t) => applies(t, d))
        .map((t) => {
          const key = `${t.id}@${d}`;
          const st = state.status[key] || {};
          return { ...t, key, date: d, baseTime: t.time, time: st.time || t.time, status: st.status || 'pending', doneAt: st.doneAt, snoozeCount: st.snoozeCount || 0, reconfirmed: st.reconfirmed || 0 };
        })
        .sort((a, b) => VD.toMin(a.time) - VD.toMin(b.time));
    },
    task(key) { const [id, d] = key.split('@'); return S.dayTasks(d).find((t) => t.id === id) || null; },
    progress(d) { const l = S.dayTasks(d); return { total: l.length, done: l.filter((t) => t.status === 'done').length }; },
    /** próxima tarefa ainda não feita (a primeira pelo horário) */
    nextTask(d) { return S.dayTasks(d).find((t) => t.status !== 'done') || null; },
    history(templateId, days = 5) {
      const out = [];
      for (let i = 1; i <= days; i++) {
        const d = VD.addDays(VD.today(), -i);
        const t = state.templates.find((x) => x.id === templateId);
        if (!t || !applies(t, d)) continue;
        const st = state.status[`${templateId}@${d}`];
        out.push({ date: d, done: !!(st && st.status === 'done'), doneAt: st && st.doneAt });
      }
      return out;
    },

    /* ---------- escrita ---------- */
    complete(key) {
      const prev = state.status[key] || {};
      const t = S.task(key);
      if (prev.status !== 'done' && t && t.medId) { const m = S.med(t.medId); if (m) m.stock = Math.max(0, m.stock - 1); }
      state.status[key] = { ...prev, status: 'done', doneAt: VD.nowTime() };
      commit();
    },
    undo(key) {
      const prev = state.status[key] || {};
      const t = S.task(key);
      if (prev.status === 'done' && t && t.medId) { const m = S.med(t.medId); if (m) m.stock += 1; }
      delete state.status[key];
      commit();
    },
    snooze(key, minutes) {
      const t = S.task(key);
      if (!t) return null;
      const base = VD.toMin(t.time) > VD.toMin(VD.nowTime()) ? t.time : VD.nowTime();
      const newTime = VD.addMinutes(base, minutes);
      const prev = state.status[key] || {};
      state.status[key] = { ...prev, status: 'snoozed', time: newTime, snoozeCount: (prev.snoozeCount || 0) + 1 };
      commit();
      return newTime;
    },
    reconfirm(key) {
      const prev = state.status[key] || {};
      state.status[key] = { ...prev, reconfirmed: (prev.reconfirmed || 0) + 1 };
      commit();
    },
    unreconfirm(key) {
      const prev = state.status[key];
      if (prev && prev.reconfirmed) { state.status[key] = { ...prev, reconfirmed: prev.reconfirmed - 1 }; commit(); }
    },
    addTemplate(t) { state.templates.push({ id: 't' + Date.now() + Math.floor(Math.random() * 99), custom: true, ...t }); commit(); },
    removeTemplate(id) {
      state.templates = state.templates.filter((t) => t.id !== id);
      if (!state.deletedTemplates.includes(id)) state.deletedTemplates.push(id);
      Object.keys(state.status).forEach((k) => { if (k.startsWith(id + '@')) delete state.status[k]; });
      commit();
    },
    addMed({ name, dose, form, instruction, stock, times }) {
      const id = 'm' + Date.now();
      state.meds.push({ id, name, dose, form, instructions: instruction ? [instruction] : ['Tomar conforme a orientação médica.'], stock });
      times.forEach((time, i) => state.templates.push({ id: `t${Date.now()}${i}`, custom: true, time, category: 'med', medId: id, startDate: VD.today(), title: name, desc: `Tomar ${dose}.${instruction ? ' ' + instruction : ''}` }));
      commit();
      return id;
    },
    removeMed(medId) {
      state.templates.filter((t) => t.medId === medId).forEach((t) => {
        Object.keys(state.status).forEach((k) => { if (k.startsWith(t.id + '@')) delete state.status[k]; });
      });
      state.templates = state.templates.filter((t) => t.medId !== medId);
      state.meds = state.meds.filter((m) => m.id !== medId);
      commit();
    },
    setSettings(patch) { state.settings = { ...state.settings, ...patch }; commit(); },
    addExtraContact({ name, phone, role }) {
      if ((state.extraContacts || []).length >= 3) return false;
      const id = 'ec' + Date.now();
      state.extraContacts = [...(state.extraContacts || []), { id, name, phone, role }];
      // se ainda não há cuidador definido, usa o primeiro contato adicionado
      if (!state.settings.caregiverId || !S.contact(state.settings.caregiverId)) {
        state.settings = { ...state.settings, caregiverId: id };
      }
      commit();
      return id;
    },
    removeExtraContact(id) {
      state.extraContacts = (state.extraContacts || []).filter((c) => c.id !== id);
      // se o cuidador removido era o atual, aponta para o próximo disponível (ou null)
      if (state.settings.caregiverId === id) {
        const next = (state.extraContacts || [])[0];
        state.settings = { ...state.settings, caregiverId: next ? next.id : null };
      }
      commit();
    },
    stepFont(dir) {
      const i = FONT_STEPS.indexOf(state.settings.fontSize);
      const n = Math.max(0, Math.min(FONT_STEPS.length - 1, i + dir));
      if (n !== i) S.setSettings({ fontSize: FONT_STEPS[n] });
      return FONT_STEPS[n];
    },
    logActivity(entry) { state.activityLog.push({ date: VD.today(), at: VD.nowTime(), ...entry }); commit(); },
    notifyFamily(reason) { state.familyLog.push({ date: VD.today(), at: VD.nowTime(), reason, to: S.caregiver ? S.caregiver.name : 'Família' }); commit(); },
    reset() { state = seed(); commit(); },
  };

  // Visitante só visualiza: qualquer escrita é bloqueada aqui (defesa extra além da interface)
  ['complete', 'undo', 'snooze', 'reconfirm', 'unreconfirm', 'addTemplate', 'removeTemplate', 'addMed', 'removeMed', 'logActivity', 'notifyFamily', 'reset', 'addExtraContact', 'removeExtraContact'].forEach((name) => {
    const fn = S[name];
    S[name] = function (...args) {
      if (guest) { if (VD.auth) VD.auth.blocked(); return null; }
      return fn.apply(S, args);
    };
  });

  S.FONT_STEPS = FONT_STEPS;
  VD.store = S;
})(window.VD);