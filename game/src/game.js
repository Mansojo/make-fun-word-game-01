// game.js — Soundalike rules: 10 rounds, 3 lives, 15 seconds a round.
// A round shows a word and its meaning; the player picks the word that
// sounds exactly the same. Right answers build a streak and pay a bonus;
// wrong answers and timeouts cost a life and reset the streak.
import { PAIRS } from './words.js';
import { mulberry32, shuffle } from './random.js';

export const ROUNDS = 10;
export const LIVES = 3;
export const ROUND_SECONDS = 15;
export const POINTS_CORRECT = 100;
export const POINTS_STREAK_STEP = 10;

export function rankFor(score, solved) {
  if (solved === ROUNDS) return 'Perfect Twin — flawless ears!';
  if (score >= 900) return 'Word Wizard!';
  if (score >= 600) return 'Sharp Ears!';
  if (score >= 300) return 'Getting Warmer!';
  return 'Keep Listening!';
}

export class Game {
  constructor(onEvent) {
    this.onEvent = onEvent; // (type, payload) — 'round' | 'feedback' | 'over'
    this.reset();
  }

  reset() {
    this.playing = false;
    this.round = 0;
    this.score = 0;
    this.lives = LIVES;
    this.streak = 0;
    this.bestStreak = 0;
    this.solved = 0;
    this.best = 0;
    this.isNewBest = false;
    this.answered = false;
    this.secondsLeft = ROUND_SECONDS;
    this.deck = [];
    this.current = null;
  }

  start(seed, best) {
    this.reset();
    this.best = best || 0;
    const rand = mulberry32(seed >>> 0 || 1);
    this.deck = shuffle(PAIRS, rand).slice(0, ROUNDS);
    this.rand = rand;
    this.playing = true;
    this.nextRound();
  }

  nextRound() {
    if (this.round >= ROUNDS || this.lives <= 0) return this.finish();
    const entry = this.deck[this.round];
    // Wrong options come from the same sound first: other spellings of this
    // word's family sound right, so they can only be beaten by the sentence.
    // Fill any leftover slots with random twins from other families — never
    // the prompt word itself, never the twin, never twice.
    const sameSound = shuffle(
      PAIRS.filter((p) => p.family === entry.family && p.word !== entry.word && p.word !== entry.twin).map((p) => p.word),
      this.rand,
    );
    const rest = shuffle(
      [...new Set(PAIRS.map((p) => p.twin))].filter(
        (w) => w !== entry.twin && w !== entry.word && !sameSound.includes(w),
      ),
      this.rand,
    );
    const wrong = [...sameSound, ...rest].slice(0, 3);
    const options = shuffle([entry.twin, ...wrong], this.rand);
    this.current = {
      word: entry.word,
      meaning: entry.meaning,
      sentence: entry.sentence,
      twin: entry.twin,
      options,
      correctIndex: options.indexOf(entry.twin),
    };
    this.round += 1;
    this.answered = false;
    this.secondsLeft = ROUND_SECONDS;
    this.onEvent('round', this.snapshot());
  }

  // The player picked option `index` (0-3). Returns the outcome.
  answer(index) {
    if (!this.playing || this.answered || !this.current) return null;
    this.answered = true;
    const correct = index === this.current.correctIndex;
    if (correct) {
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.solved += 1;
      const gained = POINTS_CORRECT + POINTS_STREAK_STEP * (this.streak - 1);
      this.score += gained;
      this.onEvent('feedback', { ...this.snapshot(), correct, gained });
    } else {
      this.lives -= 1;
      this.streak = 0;
      this.onEvent('feedback', { ...this.snapshot(), correct, gained: 0 });
    }
    return correct;
  }

  // The round timer ran out: same as a wrong answer.
  timeout() {
    if (!this.playing || this.answered) return;
    this.answered = true;
    this.lives -= 1;
    this.streak = 0;
    this.onEvent('feedback', { ...this.snapshot(), correct: false, gained: 0, timedOut: true });
  }

  // Advance after feedback was shown.
  advance() {
    if (this.lives <= 0 || this.round >= ROUNDS) return this.finish();
    this.nextRound();
  }

  finish() {
    this.playing = false;
    if (this.score > this.best) {
      this.isNewBest = true;
      this.best = this.score;
    }
    this.onEvent('over', this.snapshot());
  }

  snapshot() {
    return {
      round: this.round,
      rounds: ROUNDS,
      score: this.score,
      lives: this.lives,
      streak: this.streak,
      bestStreak: this.bestStreak,
      solved: this.solved,
      best: this.best,
      isNewBest: this.isNewBest,
      secondsLeft: this.secondsLeft,
      current: this.current,
      rank: rankFor(this.score, this.solved),
    };
  }

  // Screenshot helpers: jump straight to a mid-game or end state.
  // The play shot uses seed 4 round 3: prompt RIGHT, options RITE / STEEL /
  // WRIGHT / WRITE — two same-sound distractors, only WRITE fits the sentence.
  previewPlay(round, score, streak, seed = 4) {
    this.start(seed);
    this.round = round - 1;
    this.score = score;
    this.streak = streak;
    this.bestStreak = streak;
    this.solved = round - 1;
    this.nextRound();
    this.secondsLeft = 9;
  }

  previewEnd(score, solved, bestStreak, lives, best) {
    this.start(1, best || 0);
    this.score = score;
    this.solved = solved;
    this.bestStreak = bestStreak;
    this.lives = lives;
    this.round = ROUNDS;
    this.finish();
  }
}
