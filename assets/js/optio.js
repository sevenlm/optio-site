/* Optio : interactions du site (aucune dépendance, aucun cookie) */
{
  const top = document.querySelector('.top');
  const burger = document.querySelector('.burger');

  // Menu mobile
  if (burger && top) {
    burger.addEventListener('click', () => {
      const open = top.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
    });
  }

  // Sous-menus (clic, clavier, survol sur grand écran)
  const items = [...document.querySelectorAll('.nav li.has-menu')];
  const closeAll = except => items.forEach(li => {
    if (li !== except) { li.classList.remove('open'); li.querySelector('button.nl')?.setAttribute('aria-expanded', 'false'); }
  });
  items.forEach(li => {
    const b = li.querySelector('button.nl');
    b.addEventListener('click', e => {
      e.stopPropagation();
      // Sur grand écran, le survol a déjà ouvert le menu : le clic qui suit le garde ouvert au lieu de le refermer
      const survol = li.dataset.survol === '1';
      delete li.dataset.survol;
      const open = survol || !li.classList.contains('open');
      closeAll(li);
      li.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open);
    });
    li.addEventListener('mouseenter', () => { if (matchMedia('(min-width:1081px) and (hover:hover)').matches) { clearTimeout(li._fermeture); closeAll(li); if (!li.classList.contains('open')) li.dataset.survol = '1'; li.classList.add('open'); b.setAttribute('aria-expanded', 'true'); } });
    // Fermeture différée : un trajet en diagonale vers le sous-menu ne le referme pas
    li.addEventListener('mouseleave', () => { if (matchMedia('(min-width:1081px) and (hover:hover)').matches) { clearTimeout(li._fermeture); li._fermeture = setTimeout(() => { delete li.dataset.survol; li.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }, 250); } });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.nav')) closeAll(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeAll(); top?.classList.remove('open'); burger?.setAttribute('aria-expanded', 'false'); } });

  // Carrousel des cas chiffrés
  document.querySelectorAll('.carousel').forEach(c => {
    const track = c.querySelector('.track');
    const slides = [...track.children];
    const dots = [...c.querySelectorAll('.dots button')];
    const idx = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const go = i => { const n = (i + slides.length) % slides.length; slides[n].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' }); };
    c.querySelector('.prev')?.addEventListener('click', () => go(idx() - 1));
    c.querySelector('.next')?.addEventListener('click', () => go(idx() + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(idx() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx() - 1); } });
    let t;
    track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => { const i = idx(); dots.forEach((d, k) => d.setAttribute('aria-current', k === i)); }, 80); });
    // Ouvre directement le cas demandé dans l'adresse (#cas-2…)
    const m = location.hash.match(/^#cas-(\d)$/);
    if (m && slides[m[1] - 1]) setTimeout(() => { track.scrollLeft = (m[1] - 1) * track.clientWidth; c.scrollIntoView(); }, 60);
  });

  // Filtres des actualités
  const filters = document.querySelector('.filters');
  if (filters) {
    const cards = [...document.querySelectorAll('[data-theme-tag]')];
    filters.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      filters.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      const f = b.dataset.f;
      cards.forEach(card => { card.hidden = f !== 'tout' && !card.dataset.themeTag.split(' ').includes(f); });
    });
  }

  // Formulaire Tally : chargé uniquement après accord explicite
  document.querySelectorAll('[data-tally]').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = btn.closest('.tally');
      const f = document.createElement('iframe');
      f.src = 'https://tally.so/embed/' + btn.dataset.tally + '?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1';
      f.title = 'Formulaire de contact OptiO';
      f.loading = 'lazy';
      box.querySelector('.consent').hidden = true;
      box.appendChild(f);
    });
  });

  // Année courante
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
}
