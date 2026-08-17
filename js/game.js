// Core game state and Wordle-style guess validation. No DOM access here.

const MAX_GUESSES = 6;
const STATUS_RANK = { absent: 0, present: 1, correct: 2 };

function createGame(puzzle) {
  return {
    word: puzzle.word,
    definition: puzzle.definition,
    wordLength: puzzle.word.length,
    guesses: [], // array of [{ letter, status }, ...] per submitted guess
    currentGuess: "",
    maxGuesses: MAX_GUESSES,
    isOver: false,
    didWin: false,
    keyboardStatus: {}, // letter -> 'correct' | 'present' | 'absent'
  };
}

function addLetter(state, letter) {
  if (state.isOver) return;
  if (state.currentGuess.length >= state.wordLength) return;
  state.currentGuess += letter.toUpperCase();
}

function removeLetter(state) {
  if (state.isOver) return;
  state.currentGuess = state.currentGuess.slice(0, -1);
}

// Two-pass evaluation so duplicate letters are scored correctly:
// pass 1 claims exact matches first, pass 2 matches remaining letters against
// whatever's left in the target, so a letter is never double-counted.
function evaluateGuess(guess, target) {
  const result = new Array(guess.length).fill("absent");
  const targetLetters = target.split("");
  const guessLetters = guess.split("");

  for (let i = 0; i < guessLetters.length; i++) {
    if (guessLetters[i] === targetLetters[i]) {
      result[i] = "correct";
      targetLetters[i] = null;
      guessLetters[i] = null;
    }
  }

  for (let i = 0; i < guessLetters.length; i++) {
    if (guessLetters[i] === null) continue;
    const idx = targetLetters.indexOf(guessLetters[i]);
    if (idx !== -1) {
      result[i] = "present";
      targetLetters[idx] = null;
    }
  }

  return result;
}

function submitGuess(state) {
  if (state.isOver) return { ok: false, reason: "over" };
  if (state.currentGuess.length !== state.wordLength) {
    return { ok: false, reason: "length" };
  }
  if (!/^[A-Z]+$/.test(state.currentGuess)) {
    return { ok: false, reason: "letters" };
  }

  const statuses = evaluateGuess(state.currentGuess, state.word);
  const guessRecord = state.currentGuess.split("").map((letter, i) => ({
    letter,
    status: statuses[i],
  }));
  state.guesses.push(guessRecord);

  guessRecord.forEach(({ letter, status }) => {
    const prev = state.keyboardStatus[letter];
    if (!prev || STATUS_RANK[status] > STATUS_RANK[prev]) {
      state.keyboardStatus[letter] = status;
    }
  });

  if (state.currentGuess === state.word) {
    state.isOver = true;
    state.didWin = true;
  } else if (state.guesses.length >= state.maxGuesses) {
    state.isOver = true;
    state.didWin = false;
  }

  state.currentGuess = "";
  return { ok: true };
}
