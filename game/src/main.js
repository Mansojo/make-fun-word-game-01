// main.js — wires the game to the page: buttons, keyboard (1-4), the round
// timer, the saved best score, and the ?shot= links the screenshots use
// (?shot=start|play|end, with ?best= standing in for a stored best score).
import { Game, ROUND_SECONDS } from './game.js';
import { loadBest, saveBest } from './storage.js';
import * as view from './render.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || Date.now() % 2147483647);
const shot = params.get('shot') || 'start';
// The best score lives in local storage; ?best= overrides it for one render
// (the screenshot links use it to show the feature with a stored score).
let best = loadBest();
const bestParam = Number(params.get('best') || 0);
if (bestParam > 0) best = bestParam;

let game = null;
let timerId = null;

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    if (!game || !game.playing || game.answered) return;
    game.secondsLeft = Math.max(0, game.secondsLeft - 0.1);
    view.renderTimer(game.secondsLeft);
    if (game.secondsLeft <= 0) {
      stopTimer();
      game.timeout();
    }
  }, 100);
}

function onEvent(type, s) {
  if (type === 'round') {
    view.showScreen('play');
    view.renderTopbar(s);
    view.renderTimer(ROUND_SECONDS);
    view.renderPrompt(s);
    view.renderOptions(s, pick);
    view.renderDots(s);
    view.clearFeedback();
    startTimer();
  } else if (type === 'feedback') {
    stopTimer();
    view.renderTopbar(s);
    view.markOptions(s, lastPick, true);
    if (s.correct) {
      view.setFeedback(`That's the twin! +${s.gained} points.`, true);
    } else if (s.timedOut) {
      view.setFeedback(`Time's up — the twin was ${s.current.twin}.`, false);
    } else {
      view.setFeedback(`Not that one — the twin was ${s.current.twin}.`, false);
    }
    setTimeout(() => game.advance(), 1600);
  } else if (type === 'over') {
    stopTimer();
    if (s.isNewBest) {
      saveBest(s.score);
      best = s.score;
    }
    view.renderEnd(s);
    view.showScreen('end');
  }
}

let lastPick = -1;
function pick(index) {
  if (!game || !game.playing || game.answered) return;
  lastPick = index;
  game.answer(index);
}

function newGame() {
  game = new Game(onEvent);
  game.start(seed, best);
}

document.getElementById('btn-start').addEventListener('click', newGame);
document.getElementById('btn-again').addEventListener('click', newGame);

document.addEventListener('keydown', (e) => {
  if (!game || !game.playing || game.answered) {
    if (e.key === 'Enter' && !view.screens.start.hidden) newGame();
    return;
  }
  const n = ['1', '2', '3', '4'].indexOf(e.key);
  if (n >= 0) pick(n);
});

// Screenshot states: ?shot=play drops into round 3 mid-game (seed 4: RIGHT
// with two same-sound distractors), ?shot=end shows a finished game (780
// beats a stored best of 650, so the "New best!" badge shows). Anything else
// shows the start screen.
if (shot === 'play') {
  game = new Game(onEvent);
  game.previewPlay(3, 250, 2, 4);
} else if (shot === 'end') {
  game = new Game(onEvent);
  game.previewEnd(780, 8, 4, 2, 650);
} else {
  view.renderBestLine(best);
  view.showScreen('start');
}
