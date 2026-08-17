# Finance Wordle

A Wordle-style daily puzzle that teaches you a finance term every day. Guess the term in 6 tries, then read a plain-English explanation of what it means — win or lose.

Plain HTML/CSS/JavaScript, no frameworks, no backend, no login. Fully static, deployable on GitHub Pages.

## Play

Open `index.html` in a browser, or serve the folder with any static file server, e.g.:

```
python3 -m http.server 8000
```

then visit `http://localhost:8000`.

## How it works

- **Word bank** (`js/words.js`) — ~100 finance terms, each with an original one-to-two sentence definition, skewed toward everyday-useful concepts (APR, ISA, equity, dividend, budget, mortgage, etc.) rather than obscure jargon.
- **Daily selection** (`js/daily.js`) — deterministic, no server needed. The word bank is shuffled once with a fixed-seed PRNG (so the order isn't just alphabetical/insertion order), then the day's word is picked via `daysSinceEpoch % wordBank.length`, using UTC dates so everyone gets the same word on the same calendar day. Add `?word=APR` to the URL to load a specific term for testing.
- **Game logic** (`js/game.js`) — guess state and the two-pass Wordle scoring algorithm (exact matches first, then leftover-letter matches), which handles repeated letters correctly.
- **UI** (`js/ui.js`) — renders the board and on-screen keyboard, wires up physical/on-screen input, animates tile flips, and shows the win/lose modal with the term's definition and a countdown to the next puzzle.

No accounts, no stats persistence, no dependencies — state resets on page reload.

## Deploying to GitHub Pages

1. Push this repo to GitHub.
2. In the repo settings, go to **Pages**, and set the source to the branch/root you're deploying from.
3. GitHub will publish it at `https://<username>.github.io/<repo>/`.
