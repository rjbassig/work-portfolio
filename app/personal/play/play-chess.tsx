"use client";

import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStockfish } from "./use-stockfish";
import styles from "./play.module.css";

const pieces = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const names = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
const choices = [["w", "♔", "White"], ["b", "♚", "Black"], ["random", "♘", "Random"]] as const;
const colorName = (color: Color) => color === "w" ? "White" : "Black";

export function PlayChess() {
  const [choice, setChoice] = useState<Color | "random">("w");
  const [color, setColor] = useState<Color | null>(null);
  const [session, setSession] = useState(0);
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => () => { void audio.current?.close(); }, []);

  function toggleSound() {
    if (!sound) {
      try {
        audio.current ??= new AudioContext();
        void audio.current.resume().catch(() => {});
      } catch {
        return;
      }
    }
    setSound(!sound);
  }

  function playSound(move: Move) {
    const context = audio.current;
    if (!sound || context?.state !== "running") return;
    const tone = context.createOscillator();
    const volume = context.createGain();
    const now = context.currentTime;
    tone.frequency.setValueAtTime(move.captured ? 265 : 420, now);
    tone.frequency.exponentialRampToValueAtTime(move.captured ? 105 : 245, now + 0.065);
    volume.gain.setValueAtTime(0.08, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    tone.connect(volume).connect(context.destination);
    tone.start(now);
    tone.stop(now + 0.09);
  }

  return <section className={`shell ${styles.page}`}>
    <Link href="/personal" className="back-link">← Return to Personal</Link>
    <h1>Play Me</h1>
    {color ? <Game key={session} color={color} onReset={() => setSession((value) => value + 1)}
      onChangeColor={() => setColor(null)} sound={sound} onToggleSound={toggleSound} playSound={playSound} /> :
      <div className={styles.setup}>
        <h2>Think you can beat me?</h2>
        <p>Challenge a chess bot configured to play around my Elo rating of ~1800.</p>
        <fieldset>
          <legend>Choose your color</legend>
          <div className={styles.choices}>
            {choices.map(([value, icon, label]) => <label key={value}>
              <input type="radio" name="chess-color" checked={choice === value} onChange={() => setChoice(value)} />
              <span><b aria-hidden="true">{icon}</b>{label}</span>
            </label>)}
          </div>
        </fieldset>
        <button autoFocus={session > 0} onClick={() => setColor(choice === "random" ? (Math.random() < 0.5 ? "w" : "b") : choice)}>Start Game</button>
      </div>}
    <p className={styles.credit}>
      <a href="https://github.com/nmrugg/stockfish.js/tree/f9512ef">Stockfish 17.1 Lite source</a>
      {" · "}<a href="/stockfish/Copying.txt">GPLv3 license</a>
    </p>
  </section>;
}

function Game({ color, onReset, onChangeColor, sound, onToggleSound, playSound }: {
  color: Color;
  onReset: () => void;
  onChangeColor: () => void;
  sound: boolean;
  onToggleSound: () => void;
  playSound: (move: Move) => void;
}) {
  const [game] = useState(() => new Chess());
  const [, redraw] = useState(0);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [resigned, setResigned] = useState(false);
  const [open, setOpen] = useState(false);
  const settings = useRef<HTMLDivElement>(null);
  const gear = useRef<HTMLButtonElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const [focusIndex, setFocusIndex] = useState(0);
  const history = game.history({ verbose: true });
  const last = history.at(-1);
  const ended = resigned || game.isGameOver();
  const yourTurn = !ended && game.turn() === color;
  const legal = selected && yourTurn ? game.moves({ square: selected, verbose: true }) : [];
  const moves = history.map((move) => move.lan).join(" ");
  const position = !ended && !yourTurn ? (moves ? `position startpos moves ${moves}` : "position startpos") : null;

  function applyMove(move: string | { from: Square; to: Square; promotion?: PieceSymbol }) {
    try {
      const played = game.move(move);
      playSound(played);
      setSelected(null);
      setPromotion(null);
      redraw((value) => value + 1);
      return true;
    } catch {
      return false;
    }
  }

  const engine = useStockfish(!ended, position, applyMove);
  const squares = game.board().flat();
  if (color === "b") squares.reverse();
  const files = color === "w" ? "abcdefgh" : "hgfedcba";
  const ranks = color === "w" ? "87654321" : "12345678";
  const status = resigned ? "Randall wins by resignation." :
    game.isCheckmate() ? (game.turn() === color ? "Randall wins." : "You won!") :
    game.isDraw() ? "It's a draw." :
    engine.failed ? "Stockfish could not respond." :
    !engine.ready ? "Loading Stockfish…" : yourTurn ? "Your turn" : "Randall is thinking…";

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!settings.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        gear.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  function moveTo(from: Square, to: Square) {
    if (!yourTurn || promotion) return;
    const candidates = game.moves({ square: from, verbose: true }).filter((move) => move.to === to);
    if (!candidates.length) return;
    if (candidates.some((move) => move.promotion)) setPromotion({ from, to });
    else applyMove({ from, to });
  }

  function chooseSquare(square: Square) {
    if (!yourTurn || promotion) return;
    if (selected && legal.some((move) => move.to === square)) moveTo(selected, square);
    else setSelected(game.get(square)?.color === color && selected !== square ? square : null);
  }

  function confirmAction(message: string, action: () => void) {
    if (!ended && !window.confirm(message)) return;
    setOpen(false);
    gear.current?.focus();
    action();
  }

  return <section aria-label="Chess game">
    <div className={styles.gameHeader}>
      <div><strong>Randall</strong> <span>~1800 Elo · Chess Bot</span></div>
      <div className={styles.settings} ref={settings}>
        <button type="button" ref={gear} className={styles.gear} aria-label="Game settings" aria-expanded={open}
          aria-controls="chess-settings" onClick={() => setOpen(!open)}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 3h4l.7 2.6 1.6.9 2.6-.7 2 3.4-1.9 1.9v1.8l1.9 1.9-2 3.4-2.6-.7-1.6.9L14 21h-4l-.7-2.6-1.6-.9-2.6.7-2-3.4L5 12.9v-1.8L3.1 9.2l2-3.4 2.6.7 1.6-.9L10 3Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
        {open && <div className={styles.menu} id="chess-settings" aria-label="Game settings">
          <button disabled={ended} onClick={() => confirmAction("Resign this game?", () => {
            setSelected(null);
            setPromotion(null);
            setResigned(true);
          })}>Resign</button>
          <button onClick={() => confirmAction("Reset this game?", onReset)}>Reset Game</button>
          <button onClick={onChangeColor}>Change Color</button>
          <button type="button" role="switch" aria-checked={sound} aria-label="Sound Effects" onClick={onToggleSound}>
            Sound Effects <span aria-hidden="true">{sound ? "On" : "Off"}</span>
          </button>
        </div>}
      </div>
    </div>
    <div className={styles.gameGrid}>
      <div>
        <div ref={board} className={styles.board} role="group" aria-label={`Chessboard, ${colorName(color)} at bottom`}>
          {squares.map((piece, index) => {
            const row = Math.floor(index / 8);
            const col = index % 8;
            const square = `${files[col]}${ranks[row]}` as Square;
            const target = legal.some((move) => move.to === square);
            return <button type="button" key={square} data-square={square} data-dark={(row + col) % 2 === 1}
              data-last={last?.from === square || last?.to === square} data-target={target}
              data-check={piece?.type === "k" && piece.color === game.turn() && game.inCheck()}
              aria-label={piece ? `${square}, ${colorName(piece.color)} ${names[piece.type]}` : square}
              aria-pressed={selected === square} tabIndex={focusIndex === index ? 0 : -1}
              onFocus={() => setFocusIndex(index)} draggable={yourTurn && !promotion && piece?.color === color}
              onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", square);
                event.dataTransfer.effectAllowed = "move";
                setSelected(square);
              }}
              onDragOver={(event) => { if (target) event.preventDefault(); }}
              onDrop={(event) => {
                event.preventDefault();
                if (selected && event.dataTransfer.getData("text/plain") === selected) moveTo(selected, square);
              }}
              onKeyDown={(event) => {
                const next = event.key === "ArrowLeft" && col > 0 ? index - 1 :
                  event.key === "ArrowRight" && col < 7 ? index + 1 :
                  event.key === "ArrowUp" && row > 0 ? index - 8 :
                  event.key === "ArrowDown" && row < 7 ? index + 8 : index;
                if (next !== index) {
                  event.preventDefault();
                  board.current?.querySelectorAll("button")[next]?.focus();
                }
              }}
              onClick={() => chooseSquare(square)}>
              {col === 0 && <small className={styles.rank} aria-hidden="true">{ranks[row]}</small>}
              {row === 7 && <small className={styles.file} aria-hidden="true">{files[col]}</small>}
              {piece && <span className={styles.piece} data-color={piece.color} aria-hidden="true">{pieces[piece.type]}</span>}
            </button>;
          })}
          {promotion && <div className={styles.promotion} role="group" aria-label="Promote pawn">
            <strong>Promote pawn</strong>
            {(["q", "r", "b", "n"] as const).map((type) => <button type="button" key={type}
              autoFocus={type === "q"} aria-label={`Promote to ${names[type]}`}
              onClick={() => { applyMove({ ...promotion, promotion: type }); board.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus(); }}>{pieces[type]}</button>)}
            <button type="button" onClick={() => { setPromotion(null); board.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus(); }}>Cancel</button>
          </div>}
        </div>
        <div className={styles.player}><strong>You</strong> <span>{colorName(color)}</span></div>
      </div>
      <aside className={styles.details} aria-label="Game information">
        <p role="status">{status}</p>
        {engine.failed && !ended && <button onClick={engine.retry}>Retry Engine</button>}
        <h2>Move history</h2>
        {history.length ? <ol className={styles.history} aria-label="Moves in algebraic notation">
          {history.filter((_, index) => index % 2 === 0).map((move, index) =>
            <li key={index}><span>{move.san}</span><span>{history[index * 2 + 1]?.san}</span></li>)}
        </ol> : <p>No moves yet.</p>}
        <h2>Captured pieces</h2>
        {([color, color === "w" ? "b" : "w"] as const).map((player) => {
          const captured = history.filter((move) => move.color === player && move.captured);
          return <div className={styles.captures} key={player}>
            {player === color ? "You" : "Randall"}
            <span>{captured.length ? captured.map((move, index) =>
              <span key={index} aria-label={names[move.captured!]}>{pieces[move.captured!]}</span>) : "—"}</span>
          </div>;
        })}
        {ended && <div className={styles.actions}>
          <button onClick={onReset}>Rematch</button>
          <button onClick={onChangeColor}>Change Color</button>
          <Link href="/personal">Return to Personal</Link>
        </div>}
      </aside>
    </div>
  </section>;
}
