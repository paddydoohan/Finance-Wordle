// DOM rendering and input handling, wired up to game.js state.

(function () {
  const puzzle = getDailyPuzzle();
  const state = createGame(puzzle);

  const boardEl = document.getElementById("board");
  const keyboardEl = document.getElementById("keyboard");
  const toastEl = document.getElementById("message-toast");
  const endModal = document.getElementById("end-modal");
  const helpModal = document.getElementById("help-modal");
  const hintBtn = document.getElementById("hint-btn");
  const hintText = document.getElementById("hint-text");

  const KEYBOARD_ROWS = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACKSPACE"],
  ];

  function buildBoard() {
    boardEl.style.setProperty("--word-length", state.wordLength);
    boardEl.innerHTML = "";
    for (let r = 0; r < state.maxGuesses; r++) {
      const row = document.createElement("div");
      row.className = "row";
      row.dataset.row = String(r);
      for (let c = 0; c < state.wordLength; c++) {
        const tile = document.createElement("div");
        tile.className = "tile";
        row.appendChild(tile);
      }
      boardEl.appendChild(row);
    }
  }

  function buildKeyboard() {
    keyboardEl.innerHTML = "";
    KEYBOARD_ROWS.forEach((rowKeys) => {
      const row = document.createElement("div");
      row.className = "keyboard-row";
      rowKeys.forEach((key) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = key === "BACKSPACE" ? "⌫" : key;
        btn.className = "key" + (key.length > 1 ? " key-wide" : "");
        btn.dataset.key = key;
        btn.addEventListener("click", () => handleKey(key));
        row.appendChild(btn);
      });
      keyboardEl.appendChild(row);
    });
  }

  function renderCurrentRow() {
    const row = boardEl.querySelector(`[data-row="${state.guesses.length}"]`);
    if (!row) return;
    const tiles = row.querySelectorAll(".tile");
    tiles.forEach((tile, i) => {
      const letter = state.currentGuess[i] || "";
      tile.textContent = letter;
      tile.classList.toggle("filled", Boolean(letter));
    });
  }

  function renderSubmittedGuess(guessIndex) {
    const row = boardEl.querySelector(`[data-row="${guessIndex}"]`);
    const tiles = row.querySelectorAll(".tile");
    const guess = state.guesses[guessIndex];
    tiles.forEach((tile, i) => {
      const { letter, status } = guess[i];
      setTimeout(() => {
        tile.textContent = letter;
        tile.classList.add("flip", status);
      }, i * 250);
    });
  }

  function updateKeyboardColors() {
    Object.entries(state.keyboardStatus).forEach(([letter, status]) => {
      const btn = keyboardEl.querySelector(`[data-key="${letter}"]`);
      if (btn) {
        btn.classList.remove("correct", "present", "absent");
        btn.classList.add(status);
      }
    });
  }

  let toastTimer = null;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 1400);
  }

  function shakeCurrentRow() {
    const row = boardEl.querySelector(`[data-row="${state.guesses.length}"]`);
    if (!row) return;
    row.classList.add("shake");
    setTimeout(() => row.classList.remove("shake"), 500);
  }

  function handleKey(key) {
    if (state.isOver) return;

    if (key === "ENTER") {
      const rowIndex = state.guesses.length;
      const result = submitGuess(state);
      if (!result.ok) {
        if (result.reason === "length") showToast("Not enough letters");
        else if (result.reason === "letters") showToast("Letters only");
        shakeCurrentRow();
        return;
      }
      renderSubmittedGuess(rowIndex);
      setTimeout(() => {
        updateKeyboardColors();
        renderCurrentRow();
        if (state.isOver) showEndModal();
      }, state.wordLength * 250 + 150);
    } else if (key === "BACKSPACE") {
      removeLetter(state);
      renderCurrentRow();
    } else {
      addLetter(state, key);
      renderCurrentRow();
    }
  }

  function showEndModal() {
    document.getElementById("end-title").textContent = state.didWin
      ? "Nicely done!"
      : "Out of guesses";
    document.getElementById("end-word").textContent = state.word;
    document.getElementById("end-definition").textContent = state.definition;
    hintBtn.disabled = true;
    startCountdown();
    endModal.classList.remove("hidden");
  }

  let countdownTimer = null;
  function startCountdown() {
    const countdownEl = document.getElementById("countdown");
    function tick() {
      const now = new Date();
      const nextUTC = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 1
      );
      const diff = Math.max(0, nextUTC - now.getTime());
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      countdownEl.textContent = `${String(h).padStart(2, "0")}:${String(
        m
      ).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    tick();
    clearInterval(countdownTimer);
    countdownTimer = setInterval(tick, 1000);
  }

  function closeModals() {
    document.querySelectorAll(".modal-overlay").forEach((m) => m.classList.add("hidden"));
  }

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.close).classList.add("hidden");
    });
  });

  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) overlay.classList.add("hidden");
    });
  });

  document.getElementById("help-btn").addEventListener("click", () => {
    helpModal.classList.remove("hidden");
  });

  hintBtn.addEventListener("click", () => {
    if (state.isOver) return;
    hintText.textContent = state.definition;
    hintText.classList.remove("hidden");
    hintBtn.disabled = true;
    hintBtn.textContent = "Hint revealed";
  });

  document.addEventListener("keydown", (e) => {
    const modalOpen = !helpModal.classList.contains("hidden") || !endModal.classList.contains("hidden");
    if (modalOpen) {
      if (e.key === "Escape") closeModals();
      return;
    }
    const key = e.key.toUpperCase();
    if (key === "ENTER") handleKey("ENTER");
    else if (key === "BACKSPACE") handleKey("BACKSPACE");
    else if (/^[A-Z]$/.test(key)) handleKey(key);
  });

  buildBoard();
  buildKeyboard();
  renderCurrentRow();

  if (!puzzle) {
    showToast("No puzzle available");
  }
})();
