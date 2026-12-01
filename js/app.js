/* VivaDia — roteador por hash, cabeçalho, menu e vigia de lembretes */
(function (VD) {
  const { ic, esc, $, $$ } = VD;
  const S = VD.store;
  VD.pages = VD.pages || {};
  let current = null; // {cleanup}
  const alerted = new Set();

  const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="20" fill="#6B2F80"/><circle cx="32" cy="29" r="10" fill="#F2B53A"/><g stroke="#FBF6F2" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M32 8v6M13 29h6M45 29h6M19 16l4 4M45 16l-4 4"/><path d="M12 47c7-5 13-5 20 0s13 5 20 0"/></g></svg>`;

  VD.go = (path) => { if (location.hash === '#' + path) render(); else location.hash = path; };
  /* Uma tela com formulário pode registrar VD.leaveGuard: () => Promise<boolean> (pergunta antes de descartar o que foi digitado) */
  VD.leaveGuard = null;
  VD.back = async () => {
    if (VD.leaveGuard && !(await VD.leaveGuard())) return;
    VD.leaveGuard = null;
    if (match().name === 'jogo') return VD.go('/mental');
    if (history.length > 1) history.back(); else VD.go('/hoje');
  };

  /* ---------- rotas ---------- */
  const routes = [
    [/^\/hoje$/, 'hoje'], [/^\/agenda$/, 'agenda'], [/^\/ajuda$/, 'ajuda'],
    [/^\/medicamentos$/, 'medicamentos'], [/^\/medicamentos\/novo$/, 'novoRemedio'], [/^\/medicamentos\/(.+)$/, 'detalhe'],
    [/^\/preferencias$/, 'preferencias'], [/^\/lembrete\/(.+)$/, 'lembrete'],
    [/^\/mental$/, 'mental'], [/^\/jogo\/(\w+)$/, 'jogo'],
    [/^\/entrar$/, 'entrar'], [/^\/cadastro$/, 'cadastro'], [/^\/recuperar$/, 'recuperar'],
  ];
  const AUTH_ROUTES = ['entrar', 'cadastro', 'recuperar'];
  const GUEST_BLOCKED = ['novoRemedio', 'lembrete'];
  GUEST_BLOCKED.push('jogo'); // visitante só visualiza: não abre os jogos
  function match() {
    const path = decodeURIComponent((location.hash || '#/hoje').slice(1)) || '/hoje';
    for (const [re, name] of routes) { const m = path.match(re); if (m) return { name, params: m.slice(1), path }; }
    return { name: 'hoje', params: [], path: '/hoje' };
  }

  /* ---------- casca ---------- */
  function applyFont() {
    document.documentElement.dataset.font = S.settings.fontSize;
    // A- e A+ ficam apagados no limite, em todas as telas (inclusive entrada e aviso em tela cheia)
    const fs = S.FONT_STEPS.indexOf(S.settings.fontSize);
    $$('[data-act="fontMinus"]').forEach((b) => { b.disabled = fs === 0; });
    $$('[data-act="fontPlus"]').forEach((b) => { b.disabled = fs === S.FONT_STEPS.length - 1; });
  }

  function headerHTML(page) {
    const fs = S.FONT_STEPS.indexOf(S.settings.fontSize);
    const left = page.back
      ? `<button class="back" data-act="back" aria-label="Voltar para a tela anterior">${ic('arrow_back', { size: 1.75 })}</button><span class="header-title trunc">${esc(page.title || '')}</span>`
      : `<div class="brand">${LOGO}<b>VivaDia</b></div><span class="header-title desk-only trunc">${esc(page.title || '')}</span>`;
    return `<div class="header-in">
      <div class="row" style="min-width:0">${left}</div>
      <div class="header-right">
        <div class="fontsize" role="group" aria-label="Ajustar tamanho do texto">
          <button data-act="fontMinus" aria-label="Diminuir letras" ${fs === 0 ? 'disabled' : ''}>A-</button>
          <button data-act="fontPlus" aria-label="Aumentar letras" ${fs === S.FONT_STEPS.length - 1 ? 'disabled' : ''}>A+</button>
        </div>
        <button class="avatar" data-act="prefs" aria-label="Ajustes: avisos e tamanho das letras" title="Ajustes">${VD.initial(VD.USER.name)}${ic('settings', { fill: true, cls: 'gear', size: 0.95 })}</button>
      </div></div>`;
  }

  function navHTML(active, name) {
    const desk = window.matchMedia('(min-width: 900px)').matches;
    const items = [
      ['hoje', 'partly_cloudy_day', 'Hoje', ['hoje'], false],
      ['medicamentos', 'medication', 'Medicamentos', ['medicamentos', 'detalhe', 'novoRemedio'], false],
      ['agenda', 'event_note', 'Agenda', ['agenda'], false],
      ['mental', 'neurology', 'Atividades Mentais', ['mental'], false],
      ['ajuda', 'health_and_safety', 'Ajuda', ['ajuda'], false],
    ];
    const MED = ['medicamentos', 'detalhe', 'novoRemedio'];
    const links = items.map(([id, icon, label, names, deskOnly]) => {
      // desktop: destaca pela rota; celular: pela aba, mas as telas de medicamento acendem "Medicamentos"
      const here = desk ? names.includes(name) : (active === id && !MED.includes(name)) || (id === 'medicamentos' && MED.includes(name));
      const text = id === 'medicamentos' ? `<span class="lbl-m">Medicamentos</span><span class="lbl-d">${label}</span>`
        : id === 'mental' ? `<span class="lbl-m">Mente</span><span class="lbl-d">${label}</span>` : `<span>${label}</span>`;
      return `<a href="#/${id}"${deskOnly ? ' class="desk-only"' : ''}${here ? ' aria-current="page"' : ''}>${ic(icon)}${text}</a>`;
    }).join('');
    return `<div class="nav-brand">${LOGO}<b>VivaDia</b></div><div class="nav-in">${links}</div>`;
  }

  function render() {
    const route = match();
    const authed = VD.auth.current();
    if (!authed && !AUTH_ROUTES.includes(route.name)) { location.replace('#/entrar'); return; }
    if (authed && AUTH_ROUTES.includes(route.name)) { location.replace('#/hoje'); return; }
    if (authed && authed.guest && GUEST_BLOCKED.includes(route.name)) { VD.auth.blocked(); location.replace('#/hoje'); return; }
    const scroll = window.scrollY;
    const sameRoute = current && current.path === match().path;
    const ae = document.activeElement;
    const focusSig = sameRoute && ae && ae.closest && ae.closest('#view') && ae.dataset && ae.dataset.act ? { ...ae.dataset } : null;
    if (current && current.cleanup) { try { current.cleanup(); } catch (e) {} }
    if (!sameRoute) VD.leaveGuard = null;
    const { name, params, path } = match();
    const page = VD.pages[name](...params) || {};
    current = { path, name, cleanup: page.cleanup };
    applyFont();

    const header = $('#header'), nav = $('#nav'), view = $('#view');
    header.hidden = !!page.fullscreen;
    nav.hidden = !!page.fullscreen;
    document.body.classList.toggle('is-guest', !!(authed && authed.guest));
    $('#app').classList.toggle('fs', !!page.fullscreen);
    $('#app').classList.toggle('notab', !page.tab);
    if (!page.fullscreen) header.innerHTML = headerHTML(page) + (VD.auth.isGuest() ? `<div class="guest-bar" role="status"><span class="grow">${ic('visibility', { size: 1.4 })}Modo visitante: só visualização</span><button data-act="guestSignup">Criar conta</button></div>` : '');
    if (!page.fullscreen) nav.innerHTML = navHTML(page.tab, name);
    // celular: se o item atual estiver escondido no menu que rola, traz ele para a vista
    const navIn = nav.querySelector('.nav-in'), cur = nav.querySelector('[aria-current]');
    if (navIn && cur && navIn.scrollWidth > navIn.clientWidth) {
      const r = cur.offsetLeft + cur.offsetWidth - navIn.clientWidth;
      if (r > navIn.scrollLeft) navIn.scrollLeft = r; else if (cur.offsetLeft < navIn.scrollLeft) navIn.scrollLeft = cur.offsetLeft;
    }
    view.className = page.tab ? '' : 'no-nav';
    view.innerHTML = page.html;
    if (page.mount) page.mount(view);
    applyFont();
    window.scrollTo(0, sameRoute ? scroll : 0);
    // foco: tela nova → título da tela (leitor de tela anuncia onde a pessoa está); mesma tela → volta ao botão que estava em foco
    if (!sameRoute) {
      const h = view.querySelector('h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    } else if (focusSig) {
      const again = $$('#view [data-act]').find((x) => Object.keys(focusSig).every((k) => x.dataset[k] === focusSig[k]));
      if (again) again.focus({ preventScroll: true });
    }
    document.title = `${page.title || 'VivaDia'} — VivaDia`;
  }
  VD.render = render;

  VD.on('back', () => VD.back());
  VD.on('prefs', () => VD.go('/preferencias'));
  VD.on('guestSignup', () => { VD.auth.logout(); VD.go('/cadastro'); });
  VD.on('fontMinus', () => S.stepFont(-1));
  VD.on('fontPlus', () => S.stepFont(1));

  S.subscribe(() => { if (!$('#view [data-no-rerender]')) render(); else { applyFont(); } });
  window.addEventListener('hashchange', () => { VD.ui.speech.stop(); render(); });

  /* ---------- vigia de lembretes: avisa quando chega a hora ---------- */
  /* O celular congela a página com a tela apagada: o vigia não roda e nada toca.
     Por isso, quando há lembrete perto (ou atrasado), a tela fica acesa (Wake Lock),
     e ao voltar para o app o vigia roda na hora e ainda avisa o que atrasou até LATE_MIN. */
  const LATE_MIN = 30, AWAKE_BEFORE_MIN = 30;
  let wakeLock = null, wantAwake = false;
  async function keepAwake(on) {
    wantAwake = on;
    try {
      if (on && !wakeLock && navigator.wakeLock && !document.hidden) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { wakeLock = null; /* sem suporte ou sem permissão */ }
  }
  // alguns celulares só liberam o Wake Lock depois de um toque
  document.addEventListener('click', () => { if (wantAwake && !wakeLock) keepAwake(true); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { watchReminders(); if (wantAwake) keepAwake(true); } });

  // lembra entre recarregamentos da página quais avisos já foram dados
  try { JSON.parse(VD.session.get('vd_alerted') || '[]').forEach((x) => alerted.add(x)); } catch (e) {}
  const markAlerted = (id) => { alerted.add(id); VD.session.set('vd_alerted', JSON.stringify([...alerted].slice(-200))); };

  function watchReminders() {
    const td = VD.today(), now = VD.toMin(VD.nowTime());
    if (!VD.auth.isUser()) return keepAwake(false);
    const pending = S.dayTasks(td).filter((t) => t.status !== 'done' && t.category !== 'consulta');
    keepAwake(pending.some((t) => { const d = VD.toMin(t.time) - now; return d <= AWAKE_BEFORE_MIN && d >= -LATE_MIN; }));
    if (match().name === 'lembrete') return;
    for (const t of pending) {
      const diff = now - VD.toMin(t.time);
      const id = `${t.key}|${t.time}`;
      if (diff >= 0 && diff <= LATE_MIN && !alerted.has(id)) {
        markAlerted(id);
        // não derruba o que a pessoa está fazendo (formulário aberto, jogo, janela de confirmação): avisa com mensagem e deixa abrir quando puder
        const busy = document.querySelector('.overlay') || ['novoRemedio', 'jogo'].includes(match().name);
        if (S.settings.bigAlert && !busy) VD.go(`/lembrete/${t.key}`);
        else {
          VD.ui.toast(`Hora de: ${t.title}`, { icon: 'notifications_active', kind: 'warn', ms: 9000, action: busy ? { label: 'Abrir aviso', onClick: () => VD.go(`/lembrete/${t.key}`) } : null });
          if (S.settings.loudSound) VD.ui.alarm.play(false); else VD.ui.beep(3, false);
          VD.vibrate([300, 150, 300]);
        }
        return; // um aviso por vez: o próximo vem no ciclo seguinte, depois que este for fechado
      }
    }
  }

  function boot() {
    VD.auth.init();
    applyFont();
    render();
    watchReminders();
    setInterval(watchReminders, 15000);
    setInterval(() => { if (['hoje', 'agenda'].includes(current && current.name) && !document.querySelector('.overlay')) render(); }, 60000);
  }
  document.addEventListener('DOMContentLoaded', boot);
})(window.VD);