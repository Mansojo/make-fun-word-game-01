// render.js — everything the player sees: screens, stats, prompt, options,
// feedback and the round dots. No game rules live here, only DOM updates.
const $ = (id) => document.getElementById(id);

export const screens = {
  start: $('screen-start'),
  play: $('screen-play'),
  end: $('screen-end'),
};

export function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
}

export function renderTopbar(s) {
  $('stat-round').textContent = `${Math.min(s.round, s.rounds)} / ${s.rounds}`;
  $('stat-score').textContent = String(s.score);
  $('stat-lives').textContent = '♥ '.repeat(s.lives).trim() || '—';
  $('stat-streak').textContent = s.streak > 1 ? `${s.streak}🔥` : String(s.streak);
}

export function renderTimer(secondsLeft) {
  const fill = $('timer-fill');
  const pct = Math.max(0, (secondsLeft / 15) * 100);
  fill.style.width = `${pct}%`;
  fill.classList.toggle('low', secondsLeft <= 5);
}

export function renderPrompt(s) {
  $('prompt-word').textContent = s.current.word;
  $('prompt-meaning').textContent = s.current.meaning;
  $('prompt-sentence').textContent = s.current.sentence;
}

export function renderOptions(s, onPick) {
  const box = $('options');
  box.innerHTML = '';
  s.current.options.forEach((word, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'option';
    b.textContent = word;
    b.setAttribute('aria-label', `Option ${i + 1}: ${word}`);
    b.addEventListener('click', () => onPick(i));
    box.appendChild(b);
  });
}

export function renderDots(s) {
  const dots = $('dots');
  dots.innerHTML = '';
  for (let i = 0; i < s.rounds; i++) {
    const d = document.createElement('i');
    if (i < s.round - 1) d.className = 'done';
    else if (i === s.round - 1) d.className = 'current';
    dots.appendChild(d);
  }
}

export function markOptions(s, pickedIndex, reveal) {
  const buttons = [...document.querySelectorAll('.option')];
  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === s.current.correctIndex) b.classList.add('correct');
    else if (i === pickedIndex) b.classList.add('wrong');
    else if (reveal) b.classList.add('dim');
  });
}

export function setFeedback(text, good) {
  const el = $('feedback');
  el.textContent = text;
  el.className = `feedback ${good ? 'good' : 'bad'}`;
}

export function clearFeedback() {
  const el = $('feedback');
  el.textContent = '';
  el.className = 'feedback';
}

export function renderEnd(s) {
  $('final-score').textContent = String(s.score);
  $('final-rank').textContent = s.rank;
  $('final-solved').textContent = `${s.solved} / ${s.rounds}`;
  $('final-streak').textContent = String(s.bestStreak);
  $('final-lives').textContent = String(s.lives);
  $('final-best').textContent = String(s.best);
  $('new-best').hidden = !s.isNewBest;
}

// The best-score line on the start screen: shown only once a best exists.
export function renderBestLine(best) {
  $('best-line').hidden = !(best > 0);
  $('best-score').textContent = String(best);
}
