"use strict";

// Dizionario locale: aggiungere qui altre parole italiane per ampliarlo.
const WORDS = typeof module === "undefined"
  ? { 5: WORDS_5, 6: WORDS_6, 7: WORDS_7 }
  : { 5: require("./words-5.js").WORDS_5, 6: require("./words-6.js"), 7: require("./words-7.js") };

const fiveLetterSolutions = typeof module === "undefined"
  ? SOLUTIONS_5
  : require("./words-5.js").SOLUTIONS_5;

function evaluateGuess(guess, target) {
  const result = Array(guess.length).fill("absent");
  const remaining = {};
  for (let i = 0; i < target.length; i++) {
    if (guess[i] === target[i]) result[i] = "correct";
    else remaining[target[i]] = (remaining[target[i]] || 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (result[i] !== "correct" && remaining[guess[i]] > 0) {
      result[i] = "present";
      remaining[guess[i]]--;
    }
  }
  return result;
}

function initGame() {
  const board = document.querySelector("#board");
  const entryInput = document.querySelector("#guess-input");
  const entryForm = document.querySelector("#guess-form");
  const message = document.querySelector("#message");
  const attempts = document.querySelector("#attempts");
  const labels = {
    correct: "posto giusto",
    present: "posto sbagliato",
    absent: "non presente",
  };
  let length = 5;
  let target = "";
  let guess = "";
  let history = [];
  let finished = false;
  let invalidGuess = false;

  function render() {
    board.replaceChildren();
    for (let rowIndex = 0; rowIndex < 6; rowIndex++) {
      const row = document.createElement("div");
      row.className =
        "row" + (!finished && rowIndex === history.length ? " is-active" : "") +
        (invalidGuess && rowIndex === history.length ? " is-invalid" : "");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", `Tentativo ${rowIndex + 1}`);
      const entry = history[rowIndex];
      const letters = entry
        ? entry.word
        : rowIndex === history.length
          ? guess
          : "";
      for (let column = 0; column < length; column++) {
        const tile = document.createElement("div");
        const letter = letters[column] || "";
        const state = entry?.result[column];
        tile.className =
          "letter" + (state ? ` is-${state}` : letter ? " is-filled" : "");
        if (!finished && rowIndex === history.length && column === Math.min(guess.length, length - 1)) {
          tile.className += " is-cursor";
        }
        tile.textContent = letter;
        tile.setAttribute(
          "aria-label",
          `${column + 1}: ${letter || "vuota"}${state ? `, ${labels[state]}` : ""}`,
        );
        row.append(tile);
      }
      board.append(row);
    }
    entryInput.value = guess;
    entryInput.disabled = finished;
    entryInput.setAttribute("aria-invalid", String(invalidGuess));
    message.classList.toggle("is-error", invalidGuess);
    const left = 6 - history.length;
    attempts.textContent = finished
      ? history.at(-1)?.word === target
        ? "Completato!"
        : "Fine partita"
      : `${left} ${left === 1 ? "tentativo" : "tentativi"}`;
  }

  function start(nextLength = length) {
    invalidGuess = false;
    length = nextLength;
    entryInput.maxLength = length;
    entryInput.setAttribute("aria-label", `Scrivi una parola di ${length} lettere`);
    const pool = length === 5 ? fiveLetterSolutions : WORDS[length];
    const candidates = pool.filter((word) => word !== target);
    target = candidates[Math.floor(Math.random() * candidates.length)];
    guess = "";
    history = [];
    finished = false;
    document.querySelector(".container").style.setProperty("--length", length);
    document.querySelector("#length-label").textContent =
      `Parola di ${length} lettere`;
    message.textContent = `Trova una parola di ${length} lettere. Buona partita!`;
    render();
  }

  function input(key) {
    if (finished) return;
    if (key !== "Enter") invalidGuess = false;
    if (key === "Backspace") {
      guess = guess.slice(0, -1);
    } else if (key === "Enter") {
      if (guess.length !== length) {
        message.textContent = `Servono ${length} lettere per confermare.`;
        return;
      }
      if (!WORDS[length].includes(guess)) {
        invalidGuess = true;
        message.textContent =
          "Parola non presente nel dizionario locale. Provane un’altra.";
        render();
        return;
      }
      invalidGuess = false;
      const result = evaluateGuess(guess, target);
      history.push({ word: guess, result });
      finished = guess === target || history.length === 6;
      message.textContent =
        guess === target
          ? `Hai indovinato ${target} in ${history.length} ${history.length === 1 ? "tentativo" : "tentativi"}!`
          : finished
            ? `Tentativi terminati. La parola era ${target}.`
            : "Segui i colori e prova una nuova parola.";
      guess = "";
    } else if (/^[A-Z]$/.test(key) && guess.length < length) {
      guess += key;
      message.textContent = "";
      if (guess.length === length) {
        input("Enter");
        return;
      }
    } else return;
    render();
  }

  function focusInput() {
    if (finished) return;
    entryInput.focus({ preventScroll: true });
    entryInput.setSelectionRange(entryInput.value.length, entryInput.value.length);
  }
  entryInput.addEventListener("click", focusInput);
  entryInput.addEventListener("input", event => {
    if (finished || event.isComposing) return;
    invalidGuess = false;
    guess = entryInput.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, length);
    message.textContent = "";
    render();
    if (guess.length === length) input("Enter");
  });
  entryInput.addEventListener("compositionend", () => {
    entryInput.dispatchEvent(new Event("input"));
  });
  entryForm.addEventListener("submit", event => {
    event.preventDefault();
    input("Enter");
    focusInput();
  });
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing)
      return;
    if (
      event.target.closest("input, select, textarea") ||
      (event.target.closest("button") && ["Enter", " "].includes(event.key))
    )
      return;
    if (
      event.key === "Enter" ||
      event.key === "Backspace" ||
      /^[a-zA-Z]$/.test(event.key)
    ) {
      event.preventDefault();
      input(event.key.length === 1 ? event.key.toUpperCase() : event.key);
    }
  });
  document.querySelectorAll('[name="difficulty"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      start(Number(radio.value));
      focusInput();
    });
  });
  document.querySelector("#restart").addEventListener("click", () => {
    start();
    focusInput();
  });
  start(Number(document.querySelector('[name="difficulty"]:checked').value));
}

if (typeof document !== "undefined") initGame();
if (typeof module !== "undefined") module.exports = { evaluateGuess, WORDS };
