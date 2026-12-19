'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const chapters = [...document.querySelectorAll('.chapter')];
  const links = [...document.querySelectorAll('#toc-list a[data-chapter]')];
  const dialog = $('#toc-dialog'), toc = $('#toc'), layout = $('.reader-layout');
  const key = 'omid-ai-book-v1';
  let state = {};
  try { state = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (_) {}
  if (typeof state !== 'object' || Array.isArray(state)) state = {};
  let active = 0;
  const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch (_) {} };
  const normalize = s => s.normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[\u200c\s]+/g,' ').trim().toLocaleLowerCase('fa');
  const texts = chapters.map(s => normalize(s.textContent));
  const applySettings = () => {
    const size = Number(state.size);
    state.size = Number.isFinite(size) ? Math.min(27, Math.max(18, size)) : 21;
    document.documentElement.style.setProperty('--size', state.size + 'px');
    document.body.classList.toggle('night', state.night === true);
    $('#theme').setAttribute('aria-pressed', String(state.night === true));
    $('#theme').textContent = state.night === true ? 'حالت روز' : 'حالت شب';
    $('#font-down').disabled = state.size <= 18; $('#font-up').disabled = state.size >= 27;
  };
  applySettings();
  $('#font-down').addEventListener('click', () => { state.size--; applySettings(); save(); });
  $('#font-up').addEventListener('click', () => { state.size++; applySettings(); save(); });
  $('#theme').addEventListener('click', () => { state.night = !state.night; applySettings(); save(); });
  function closeToc() { if (dialog.open) dialog.close(); }
  dialog.addEventListener('close', () => { layout.prepend(toc); document.body.classList.remove('dialog-open'); $('#toc-open').focus(); });
  $('#toc-open').addEventListener('click', () => { $('#mobile-toc').append(toc); dialog.showModal(); document.body.classList.add('dialog-open'); });
  $('#toc-close').addEventListener('click', closeToc);
  dialog.addEventListener('click', e => { if(e.target === dialog) { const r=dialog.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) closeToc(); }});
  $('#book-search').addEventListener('input', e => {
    const words = normalize(e.target.value).split(' ').filter(Boolean);
    let count = 0;
    links.forEach((a,i) => {
      const match = words.every(w => texts[i].includes(w)); a.parentElement.hidden = !match;
      a.querySelector('.search-snippet')?.remove();
      if (match) {
        count++;
        if (words.length) {
          const pos = texts[i].indexOf(words[0]);
          const snippet = document.createElement('span'); snippet.className = 'search-snippet';
          snippet.textContent = '… ' + texts[i].slice(Math.max(0,pos-28),pos+95) + ' …'; a.append(snippet);
        }
      }
    });
    document.querySelectorAll('.toc-group').forEach(g => { g.hidden = words.length > 0; });
    $('#search-status').textContent = words.length ? (count ? count.toLocaleString('fa-IR')+' بخش پیدا شد' : 'نتیجه‌ای پیدا نشد؛ واژهٔ دیگری بنویسید.') : '';
  });
  const mark = chapters.find(s => s.id === state.chapter);
  if (mark && mark.id !== 'intro') {
    $('#resume').hidden = false; $('#resume').href = '#' + mark.id;
    $('#resume').textContent = 'ادامهٔ مطالعه: ' + mark.querySelector('h2').textContent;
  }
  function route(focus = true) {
    let id; try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { id = ''; }
    const target = document.getElementById(id);
    const section = target?.closest('.chapter') || chapters[0];
    active = chapters.indexOf(section);
    chapters.forEach(s => { s.hidden = s !== section; });
    links.forEach(a => { if(a.dataset.chapter === section.id) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current'); });
    $('#reading-progress').textContent = 'بخش ' + (active+1).toLocaleString('fa-IR') + ' از ' + chapters.length.toLocaleString('fa-IR') + ' · ' + section.querySelector('h2').textContent;
    const prev = $('#prev-chapter'), next = $('#next-chapter');
    prev.hidden = active === 0; next.hidden = active === chapters.length-1;
    if(active > 0) { prev.href = '#'+chapters[active-1].id; prev.textContent = '→ بخش قبل'; }
    if(active < chapters.length-1) { next.href = '#'+chapters[active+1].id; next.textContent = 'بخش بعد ←'; }
    if(focus || !mark) { state.chapter = section.id; save(); }
    document.title = section.querySelector('h2').textContent + ' | هوش مصنوعی؛ از فهم تا ساخت';
    if(focus) {
      const position = target && target !== section ? target : section.querySelector('h2');
      position.tabIndex = -1; position.focus({preventScroll:true}); position.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  document.addEventListener('click', e => {
    const a=e.target.closest('a[href^="#"]');
    if(!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button!==0) return;
    const id=a.getAttribute('href').slice(1), target=document.getElementById(id);
    if(!target?.closest('.chapter')) return;
    e.preventDefault(); closeToc();
    if(location.hash !== '#'+id) history.pushState(null,'','#'+id);
    route(true);
  });
  window.addEventListener('hashchange', () => route(true));
  document.documentElement.classList.add('enhanced');
  $('.chapter-nav').hidden = false;
  route(Boolean(location.hash));
})();
