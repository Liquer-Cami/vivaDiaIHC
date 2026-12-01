/* VivaDia — componentes compartilhados: toast, diálogos, sheets, selos, som e voz */
(function (VD) {
  const { esc, ic, $ } = VD;

  /* ---------- Toast ---------- */
  /** opts: {kind, icon, sub, ms, action: {label, onClick}} — com "action" o aviso fica mais tempo na tela */
  function toast(msg, opts = {}) {
    let wrap = $('#toasts');
    if (!wrap) { wrap = document.createElement('div'); wrap.id = 'toasts'; wrap.className = 'toast-wrap'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
    const el = document.createElement('div');
    el.className = `toast ${opts.kind || ''}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `${ic(opts.icon || 'check_circle', { fill: true })}<div class="grow"><div class="t-bold">${esc(msg)}</div>${opts.sub ? `<div class="t-md" style="opacity:.9">${esc(opts.sub)}</div>` : ''}</div>${opts.action ? `<button type="button" class="toast-act">${esc(opts.action.label)}</button>` : ''}`;
    wrap.appendChild(el);
    VD.vibrate(40);
    const kill = () => { el.style.transition = 'opacity .25s'; el.style.opacity = 0; setTimeout(() => el.remove(), 260); };
    el.addEventListener('click', kill);
    if (opts.action) {
      el.querySelector('.toast-act').addEventListener('click', (e) => { e.stopPropagation(); kill(); opts.action.onClick(); });
    }
    setTimeout(kill, opts.ms || (opts.action ? 7000 : 3200));
  }

  /* ---------- Overlay / Sheet ---------- */
  function openOverlay(html, { onMount, onClose, dismissable = true } = {}) {
    const opener = document.activeElement;
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = `<div class="modal">${html}</div>`;
    const heading = ov.querySelector('h2, h3');
    if (heading) { heading.id = heading.id || 'dlg-' + Date.now(); ov.setAttribute('aria-labelledby', heading.id); }
    let closed = false;
    const onKey = (e) => { if (e.key !== 'Escape' || !dismissable) return; const all = document.querySelectorAll('.overlay'); if (all[all.length - 1] === ov) close(); };
    const close = () => {
      if (closed) return; closed = true;
      document.removeEventListener('keydown', onKey);
      ov.remove();
      if (!document.querySelector('.overlay')) document.body.style.overflow = '';
      if (opener && opener.focus && document.contains(opener)) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
      if (onClose) onClose();
    };
    if (dismissable) { ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); }); document.addEventListener('keydown', onKey); }
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    ov.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    if (onMount) onMount(ov, close);
    const first = ov.querySelector('[data-autofocus], [autofocus], .input, .btn');
    if (first && first.tagName === 'INPUT') {} else if (first) first.focus({ preventScroll: true });
    return { el: ov, close };
  }

  /** Diálogo de confirmação (Promise<boolean>). Em ações perigosas o foco começa em "Cancelar", não em "Sim". */
  function confirmDialog({ title, text, sub, yes = 'Sim', no = 'Cancelar', icon = 'help', danger = false }) {
    return new Promise((resolve) => {
      const h = `
        <div class="row">
          <div class="iconchip lg round" style="background:var(--accent-soft);color:var(--accent)">${ic(icon, { fill: true, size: 2 })}</div>
          <div><div class="t-small c-accent">${danger ? 'Atenção' : 'Confirmação'}</div><h3 class="t-h2">${esc(title)}</h3></div>
        </div>
        <div class="card tint flat stack-xs" style="padding:.9rem 1rem">
          <p class="t-h3">${esc(text)}</p>
          ${sub ? `<p class="t-md muted">${esc(sub)}</p>` : ''}
        </div>
        <div class="stack">
          <button class="btn lg ${danger ? 'btn-danger' : 'btn-primary'}" data-yes>${ic('check')}<span>${esc(yes)}</span></button>
          <button class="btn lg btn-soft" data-no${danger ? ' data-autofocus' : ''}>${ic('close')}<span>${esc(no)}</span></button>
        </div>`;
      let answered = false, closeFn = null;
      const finish = (v) => { if (answered) return; answered = true; resolve(v); if (closeFn) closeFn(); };
      const { el, close } = openOverlay(h, { dismissable: true, onClose: () => finish(false) });
      closeFn = close;
      el.querySelector('[data-yes]').addEventListener('click', () => finish(true));
      el.querySelector('[data-no]').addEventListener('click', () => finish(false));
    });
  }

  /* ---------- Selos de status (ícone + texto, nunca só cor) ---------- */
  function statusBadge(status, extra = {}) {
    const map = {
      done: ['done', 'check_circle', extra.label || 'Feita'],
      pending: ['pending', 'schedule', extra.label || 'Pendente'],
      snoozed: ['snoozed', 'snooze', extra.label || 'Adiada'],
      missed: ['missed', 'error', extra.label || 'Não marcada'],
    };
    const [cls, icon, label] = map[status] || map.pending;
    return `<span class="badge ${cls}">${ic(icon)}<span>${esc(label)}</span></span>`;
  }

  /** Selo de uma tarefa do dia: Feita/Tomado, Adiada, Atrasada, Não marcada, Agendada ou Pendente (sempre ícone + texto) */
  function taskBadge(t, { time = false } = {}) {
    const isMed = !!t.medId;
    if (t.status === 'done') return statusBadge('done', { label: `${isMed ? 'Tomado' : 'Feita'}${time && t.doneAt ? ' ' + t.doneAt : ''}` });
    if (t.status === 'snoozed') return statusBadge('snoozed', { label: `Adiada p/ ${t.time}` });
    if (t.category === 'consulta' && t.date >= VD.today()) return statusBadge('pending', { label: 'Agendada' });
    if (t.date < VD.today()) return statusBadge('missed', { label: 'Não marcada' });
    if (t.date === VD.today() && VD.toMin(t.time) < VD.toMin(VD.nowTime())) return statusBadge('missed', { label: 'Atrasada' });
    return statusBadge('pending', { label: 'Pendente' });
  }

  function catChip(category, size = '') {
    const c = VD.CATEGORIES[category] || VD.CATEGORIES.med;
    return `<div class="iconchip ${size} cat-${category}">${ic(c.icon, { fill: true })}</div>`;
  }

  function segments(done, total) {
    return `<div class="segments" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</div>`;
  }

  /* ---------- Som (WebAudio) ---------- */
  /* Celulares (Android e iPhone) só liberam o som depois de um toque na tela.
     Por isso o áudio é criado e "destravado" no primeiro toque, e o lembrete
     que chega depois (sem toque) já encontra o som liberado. */
  let audioCtx = null;
  const AC = window.AudioContext || window.webkitAudioContext;
  function getCtx() {
    if (!audioCtx && AC) audioCtx = new AC();
    return audioCtx;
  }
  function unlockAudio() {
    try {
      // iPhone (iOS 17+): toca mesmo com a chave de silencioso ligada
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      const ctx = getCtx(); if (!ctx) return;
      if (ctx.state !== 'running') ctx.resume();
      // som vazio para destravar o áudio no iPhone
      const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
      s.buffer = b; s.connect(ctx.destination); s.start(0);
    } catch (e) { /* sem áudio disponível */ }
  }
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
  // ao voltar para o app, o iPhone pode ter "interrompido" o áudio
  document.addEventListener('visibilitychange', () => { if (!document.hidden && audioCtx && audioCtx.state !== 'running') audioCtx.resume().catch(() => {}); });

  function beep(times = 1, loud = true) {
    try {
      const ctx = getCtx(); if (!ctx) return;
      if (ctx.state !== 'running') { ctx.resume().then(() => playBeeps(times, loud)).catch(() => {}); return; }
      playBeeps(times, loud);
    } catch (e) { /* sem áudio disponível */ }
  }
  function playBeeps(times, loud) {
    try {
      for (let i = 0; i < times; i++) {
        const t0 = audioCtx.currentTime + i * 0.34;
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.value = i % 2 ? 880 : 1046;
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(loud ? 0.5 : 0.18, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t0); o.stop(t0 + 0.32);
      }
    } catch (e) { /* sem áudio disponível */ }
  }

  /* ---------- Alarme (elemento <audio>) ---------- */
  /* No celular o WebAudio falha com frequência: no iPhone ele fica "interrompido" depois
     que a tela apaga e só volta com um toque, e respeita a chave de silencioso.
     Um <audio> que já tocou uma vez durante um toque pode tocar depois sozinho,
     então o alarme usa um <audio> com o som gerado aqui mesmo (WAV) e, se falhar, cai no WebAudio. */
  function alarmWav() {
    const rate = 22050, secs = 1.0, n = Math.floor(rate * secs);
    const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const t = i / rate, k = Math.floor(t / 0.34), local = t - k * 0.34;
      let s = 0;
      if (k < 3 && local < 0.3) {
        const env = local < 0.02 ? local / 0.02 : Math.exp(-(local - 0.02) * 22);
        s = Math.sin(2 * Math.PI * (k % 2 ? 880 : 1046) * t) * env * 0.9;
      }
      v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true);
    }
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  let alarmEl = null, alarmReady = false;
  try { alarmEl = new Audio(alarmWav()); alarmEl.preload = 'auto'; alarmEl.setAttribute('playsinline', ''); } catch (e) { alarmEl = null; }
  function unlockAlarm() {
    if (!alarmEl || alarmReady || !alarmEl.paused) return;
    alarmEl.muted = true;
    const p = alarmEl.play();
    const done = () => { alarmEl.pause(); alarmEl.currentTime = 0; alarmEl.muted = false; };
    if (p && p.then) p.then(() => { alarmReady = true; done(); }).catch(() => { alarmEl.muted = false; });
    else { alarmReady = true; done(); }
  }
  ['touchend', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, unlockAlarm, { capture: true, passive: true }));
  const alarm = {
    /** toca o alarme forte; loop=true repete até stop() */
    play(loop = false) {
      if (!alarmEl) return beep(3);
      alarmEl.loop = loop; alarmEl.muted = false; alarmEl.currentTime = 0;
      const p = alarmEl.play();
      // bloqueado pelo navegador: tenta pelo WebAudio
      if (p && p.catch) p.catch(() => { beep(3); if (loop) alarm._fallback = setInterval(() => beep(3), 1000); });
    },
    stop() {
      clearInterval(alarm._fallback); alarm._fallback = null;
      if (alarmEl) { alarmEl.pause(); alarmEl.loop = false; alarmEl.currentTime = 0; }
    },
  };

  /* ---------- Voz ---------- */
  const speech = {
    supported: 'speechSynthesis' in window,
    speak(text, { onstart, onend } = {}) {
      if (!this.supported) return false;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR'; u.rate = 0.9;
      u.onstart = onstart || null; u.onend = onend || null; u.onerror = onend || null;
      window.speechSynthesis.speak(u);
      return true;
    },
    stop() { if (this.supported) window.speechSynthesis.cancel(); },
  };

  VD.ui = { toast, openOverlay, confirmDialog, statusBadge, taskBadge, catChip, segments, beep, alarm, speech };
})(window.VD);
