/* ---------- Mobile menu ---------- */

const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');

function setMenu(open) {
  siteNav.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.addEventListener('click', () => {
  setMenu(!siteNav.classList.contains('open'));
});

siteNav.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && siteNav.classList.contains('open')) {
    setMenu(false);
    menuToggle.focus();
  }
});

/* ---------- Highlight the current section in the menu ---------- */

const navLinks = [...siteNav.querySelectorAll('a')];
const sections = navLinks.map((link) => document.querySelector(link.hash));

function updateActiveLink() {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const marker = window.innerHeight * 0.4;
  let current = 0;

  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= marker) current = i;
  });
  // The last section can be too short to ever reach the marker.
  if (atBottom) current = sections.length - 1;

  navLinks.forEach((link, i) => {
    link.classList.toggle('active', i === current);
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

window.addEventListener('scroll', updateActiveLink, { passive: true });
window.addEventListener('resize', updateActiveLink);
updateActiveLink();

/* ---------- Reveal sections on scroll ---------- */

const revealObserver = new IntersectionObserver((entries) => {
  entries
    .filter((entry) => entry.isIntersecting)
    .forEach((entry, i) => {
      // Items that appear together come in one after another.
      entry.target.style.setProperty('--reveal-delay', `${i * 0.08}s`);
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    });
}, { threshold: 0.15 });

document
  .querySelectorAll('.section > :not(.about, .cards), .about > *, .card')
  .forEach((element) => {
    element.classList.add('reveal');
    revealObserver.observe(element);
  });

/* ---------- Hero grid ---------- */

const GRID_SIZE = 10;
const hero = document.querySelector('.hero');
const heroGrid = document.querySelector('.hero-grid');
const animationToggle = document.querySelector('.animation-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
  const square = document.createElement('div');
  square.classList.add('element');
  heroGrid.appendChild(square);
}

const squares = [...heroGrid.children];

/* ---------- Hero grid: looping animation ---------- */

// Percentages are relative to each square, so the motion scales with --cell.
function staggerFromCenter(value, axis) {
  return anime.stagger(value, { grid: [GRID_SIZE, GRID_SIZE], from: 'center', axis });
}

function createGridAnimation() {
  return anime
    .timeline({
      targets: squares,
      easing: 'easeInOutExpo',
      loop: true,
      autoplay: false,
      delay: staggerFromCenter(100),
    })
    .add({
      rotateZ: 180,
      translateY: staggerFromCenter('-50%', 'y'),
      translateX: staggerFromCenter('-50%', 'x'),
      opacity: 1,
    })
    .add({ borderRadius: '50%' })
    .add({ scale: 0.2, opacity: 0.2 })
    .add({
      translateY: staggerFromCenter('0%', 'y'),
      translateX: staggerFromCenter('0%', 'x'),
      opacity: 1,
    })
    .add({ scale: 1, borderRadius: '0%' })
    .add({ rotateZ: -90 });
}

// If the CDN is unreachable the static grid is still shown.
if (window.anime) {
  const gridAnimation = createGridAnimation();
  let pausedByUser = false;
  let heroVisible = true;

  const updatePlayback = () => {
    animationToggle.hidden = reducedMotion.matches;
    animationToggle.textContent = pausedByUser ? 'Play animation' : 'Pause animation';

    if (reducedMotion.matches) {
      gridAnimation.pause();
      gridAnimation.seek(0);
    } else if (pausedByUser || !heroVisible) {
      gridAnimation.pause();
    } else if (gridAnimation.paused) {
      gridAnimation.play();
    }
  };

  animationToggle.addEventListener('click', () => {
    pausedByUser = !pausedByUser;
    updatePlayback();
  });
  reducedMotion.addEventListener('change', updatePlayback);

  // Do not spend CPU on the animation while it is scrolled out of view.
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    updatePlayback();
  }).observe(heroGrid);

  updatePlayback();
}

/* ---------- Hero grid: react to the mouse ---------- */

const GLOW_RADIUS = 3.5; // in squares
let glowFrame = 0;
let pointer = null;

function updateGlow() {
  glowFrame = 0;
  const radius = squares[0].offsetWidth * GLOW_RADIUS;

  // Read every position first, then write, to avoid repeated layout work.
  const glows = squares.map((square) => {
    if (!pointer) return 0;
    const box = square.getBoundingClientRect();
    const distance = Math.hypot(
      box.left + box.width / 2 - pointer.x,
      box.top + box.height / 2 - pointer.y
    );
    return Math.max(0, 1 - distance / radius);
  });

  squares.forEach((square, i) => square.style.setProperty('--glow', glows[i].toFixed(2)));
}

function setPointer(position) {
  pointer = position;
  if (!glowFrame) glowFrame = requestAnimationFrame(updateGlow);
}

hero.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'mouse' && !reducedMotion.matches) {
    setPointer({ x: event.clientX, y: event.clientY });
  }
});
hero.addEventListener('pointerleave', () => setPointer(null));
