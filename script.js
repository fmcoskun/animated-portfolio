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

/*
 * The looping motion writes transform, opacity and border-radius on the squares.
 * Patterns, ripples and the opening scene use the CSS variables below instead,
 * so they can run together with it without overwriting each other.
 */
const cells = squares.map((square, i) => ({
  square,
  column: i % GRID_SIZE,
  row: Math.floor(i / GRID_SIZE),
  x: 0, // offset from its place, in squares
  y: 0,
  lit: 0, // 0 to 1: part of the current pattern
  dim: 0, // 0 to 1: background of the current pattern
  lastStyle: '',
}));
const ripples = new Set();

function rippleStrength(cell) {
  let strength = 0;
  ripples.forEach(({ column, row, radius }) => {
    const distance = Math.hypot(cell.column - column, cell.row - row);
    strength = Math.max(strength, 1 - Math.abs(distance - radius) / 1.5);
  });
  return strength;
}

function renderCells() {
  cells.forEach((cell) => {
    const values = {
      '--x': `${(cell.x * 100).toFixed(1)}%`,
      '--y': `${(cell.y * 100).toFixed(1)}%`,
      '--lit': cell.lit.toFixed(3),
      '--dim': cell.dim.toFixed(3),
      '--ripple': rippleStrength(cell).toFixed(3),
    };
    const style = Object.values(values).join();
    if (style === cell.lastStyle) return;
    cell.lastStyle = style;
    Object.entries(values).forEach(([name, value]) => cell.square.style.setProperty(name, value));
  });
}

/* ---------- Hero grid: patterns ---------- */

const PATTERNS = [
  // AI
  [
    '..........',
    '.###..###.',
    '#...#..#..',
    '#...#..#..',
    '#...#..#..',
    '#####..#..',
    '#...#..#..',
    '#...#..#..',
    '#...#.###.',
    '..........',
  ],
  // Code: </>
  [
    '..........',
    '.....#....',
    '..#..#.#..',
    '.#...#..#.',
    '#...##...#',
    '.#..#...#.',
    '..#.#..#..',
    '....#.....',
    '..........',
    '..........',
  ],
  // Data: rising bar chart
  [
    '..........',
    '.......##.',
    '.......##.',
    '.......##.',
    '....##.##.',
    '....##.##.',
    '.##.##.##.',
    '.##.##.##.',
    '.##.##.##.',
    '..........',
  ],
  // Infrastructure: server rack
  [
    '##########',
    '#.#.#....#',
    '#........#',
    '##########',
    '#.#.#....#',
    '#........#',
    '##########',
    '#.#.#....#',
    '#........#',
    '##########',
  ],
];

// Percentages are relative to each square, so the motion scales with --cell.
function staggerFromCenter(value, axis) {
  return anime.stagger(value, { grid: [GRID_SIZE, GRID_SIZE], from: 'center', axis });
}

function createPatternAnimation(pattern, onComplete) {
  const isLit = (cell) => pattern[cell.row][cell.column] === '#';

  return anime
    .timeline({
      targets: cells,
      easing: 'easeInOutQuad',
      duration: 600,
      autoplay: false,
      update: renderCells,
      complete: onComplete,
    })
    .add({
      lit: (cell) => (isLit(cell) ? 1 : 0),
      dim: (cell) => (isLit(cell) ? 0 : 1),
      delay: staggerFromCenter(60),
    })
    .add({ lit: 0, dim: 0, delay: staggerFromCenter(60) }, '+=2000');
}

/* ---------- Hero grid: opening scene ---------- */

// Squares start as small dots scattered over the grid area and fly into place.
function createOpeningAnimation(onComplete) {
  cells.forEach((cell) => {
    cell.x = anime.random(-10, 100) / 10 - cell.column;
    cell.y = anime.random(-10, 100) / 10 - cell.row;
    cell.dim = 1;
  });
  renderCells();

  return anime({
    targets: cells,
    x: 0,
    y: 0,
    dim: 0,
    easing: 'easeInOutCubic',
    duration: 1100,
    delay: staggerFromCenter(60),
    autoplay: false,
    update: renderCells,
    complete: onComplete,
  });
}

/* ---------- Hero grid: main motion ---------- */

function createGridAnimation(onComplete) {
  return anime
    .timeline({
      targets: squares,
      easing: 'easeInOutExpo',
      autoplay: false,
      delay: staggerFromCenter(100),
      complete: onComplete,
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

/* ---------- Hero grid: playback ---------- */

// Order: opening scene, then pattern, main motion, next pattern, main motion...
// If the CDN is unreachable the static grid is still shown.
if (window.anime) {
  const gridAnimation = createGridAnimation(playNextPattern);
  let current = null;
  let patternIndex = 0;
  let pausedByUser = false;
  let heroVisible = true;

  function playNextPattern() {
    current = createPatternAnimation(PATTERNS[patternIndex], playGridAnimation);
    patternIndex = (patternIndex + 1) % PATTERNS.length;
    current.play();
  }

  function playGridAnimation() {
    current = gridAnimation;
    current.restart();
  }

  function showStaticGrid() {
    if (current) current.pause();
    current = null;
    gridAnimation.seek(0);
    cells.forEach((cell) => Object.assign(cell, { x: 0, y: 0, lit: 0, dim: 0 }));
    renderCells();
  }

  function updatePlayback() {
    animationToggle.hidden = reducedMotion.matches;
    animationToggle.textContent = pausedByUser ? 'Play animation' : 'Pause animation';

    if (reducedMotion.matches) {
      showStaticGrid();
    } else if (pausedByUser || !heroVisible) {
      if (current) current.pause();
    } else if (!current) {
      playNextPattern();
    } else if (current.paused) {
      current.play();
    }
  }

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

  if (!reducedMotion.matches) current = createOpeningAnimation(playNextPattern);
  updatePlayback();

  // Click or tap: a ripple spreads from the nearest square.
  heroGrid.addEventListener('click', (event) => {
    if (reducedMotion.matches) return;

    const distances = squares.map((square) => distanceTo(square, event.clientX, event.clientY));
    const { column, row } = cells[distances.indexOf(Math.min(...distances))];
    const ripple = { column, row, radius: -1.5 };
    ripples.add(ripple);

    anime({
      targets: ripple,
      radius: GRID_SIZE * 1.5,
      easing: 'linear',
      duration: 1200,
      update: renderCells,
      complete: () => {
        ripples.delete(ripple);
        renderCells();
      },
    });
  });
}

/* ---------- Hero grid: react to the mouse ---------- */

const GLOW_RADIUS = 3.5; // in squares
let glowFrame = 0;
let pointer = null;

function distanceTo(square, x, y) {
  const box = square.getBoundingClientRect();
  return Math.hypot(box.left + box.width / 2 - x, box.top + box.height / 2 - y);
}

function updateGlow() {
  glowFrame = 0;
  const radius = squares[0].offsetWidth * GLOW_RADIUS;

  // Read every position first, then write, to avoid repeated layout work.
  const glows = squares.map((square) =>
    pointer ? Math.max(0, 1 - distanceTo(square, pointer.x, pointer.y) / radius) : 0
  );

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
