"use client";

import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Chessboard, ChessPiece } from "@/components/chessboard";
import { openingName, repertoireMove } from "./opening-book";
import { useStockfish } from "./use-stockfish";
import styles from "./play.module.css";

const names = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
const choices = [["w", "White"], ["b", "Black"], ["random", "Random"]] as const;
const colorName = (color: Color) => color === "w" ? "White" : "Black";
const otherColor = (color: Color) => color === "w" ? "b" : "w";

export function PlayChess() {
  const [choice, setChoice] = useState<Color | "random">("w");
  const [color, setColor] = useState<Color | null>(null);
  const [setup, setSetup] = useState(false);
  const [session, setSession] = useState(0);
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const launch = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const startTimer = useRef<number | undefined>(undefined);
  const [starting, setStarting] = useState(false);

  useEffect(() => () => { window.clearTimeout(startTimer.current); void audio.current?.close(); }, []);
  useEffect(() => {
    if (!setup) return;
    const frame = window.requestAnimationFrame(() => close.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [setup]);

  function exit() {
    window.clearTimeout(startTimer.current);
    setStarting(false);
    setColor(null);
    setSetup(false);
    launch.current?.focus();
  }

  function start() {
    const nextColor = choice === "random" ? (Math.random() < 0.5 ? "w" : "b") : choice;
    setStarting(true);
    setSetup(false);
    startTimer.current = window.setTimeout(() => {
      setColor(nextColor);
      setStarting(false);
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 240);
  }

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
    const [attack, release] = /[+#]$/.test(move.san) ? [520, 680] :
      move.isKingsideCastle() || move.isQueensideCastle() ? [300, 455] :
      move.captured ? [265, 105] : [420, 245];
    tone.frequency.setValueAtTime(attack, now);
    tone.frequency.exponentialRampToValueAtTime(release, now + 0.065);
    volume.gain.setValueAtTime(0.08, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    tone.connect(volume).connect(context.destination);
    tone.start(now);
    tone.stop(now + 0.09);
  }

  return <>
    <div className="personal-intro"><h1>randall bassig <span>
      <button ref={launch} className={styles.launch} aria-controls="chess"
        aria-expanded={setup || color !== null} onClick={() => {
          if (color) document.getElementById("chess")?.querySelector<HTMLButtonElement>('[aria-label="Game settings"]')?.focus();
          else if (!starting) setSetup(true);
        }}>
        Play Me <i aria-hidden="true">→</i>
      </button>
    </span></h1></div>
    <section className={`game-study ${styles.page}`} id="chess" aria-label="Personal chess">
      <Chessboard suspended={color !== null} dimmed={setup || starting} overlay={<div className={styles.shade}
        data-open={setup} inert={!setup} onKeyDown={(event) => {
        if (event.key === "Escape") exit();
      }}>
      <div className={styles.setup} role="group" aria-label="Play Me setup">
        <button ref={close} className={styles.close} onClick={exit} aria-label="Close chess setup">×</button>
        <h2>Play Me</h2>
        <strong>Think you can beat me?</strong>
        <p>Challenge a chess bot that plays around my Elo rating of ~1800 and follows my personal opening repertoire.</p>
        <fieldset>
          <legend>Choose your color</legend>
          <div className={styles.choices}>
            {choices.map(([value, label]) => <label key={value}>
              <input type="radio" name="chess-color" checked={choice === value} onChange={() => setChoice(value)} />
              <span><ChessPiece color={value === "b" ? "b" : "w"} type={value === "random" ? "n" : "k"} />{label}</span>
            </label>)}
          </div>
        </fieldset>
        <button className={styles.primary} onClick={start}>Start Game <i aria-hidden="true">→</i></button>
      </div></div>} />
      {color && <Game key={session} color={color} onReset={() => setSession((value) => value + 1)}
        onChangeColor={() => { setColor(null); setSetup(true); }} onExit={exit}
        sound={sound} onToggleSound={toggleSound} playSound={playSound} />}
    </section>
  </>;
}

function Game({ color, onReset, onChangeColor, onExit, sound, onToggleSound, playSound }: {
  color: Color;
  onReset: () => void;
  onChangeColor: () => void;
  onExit: () => void;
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
  const [dragging, setDragging] = useState<Square | null>(null);
  const [pending, setPending] = useState<{ label: string; text: string; action: () => void } | null>(null);
  const settings = useRef<HTMLDivElement>(null);
  const gear = useRef<HTMLButtonElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const moveList = useRef<HTMLOListElement>(null);
  const [focusIndex, setFocusIndex] = useState(0);
  const history = game.history({ verbose: true });
  const last = history.at(-1);
  const ended = resigned || game.isGameOver();
  const yourTurn = !ended && game.turn() === color;
  const legal = selected && yourTurn ? game.moves({ square: selected, verbose: true }) : [];
  const moves = history.map((move) => move.lan).join(" ");
  const bookMove = !ended && !yourTurn ? repertoireMove(game, history.length) : null;
  const position = !ended && !yourTurn && !bookMove ? (moves ? `position startpos moves ${moves}` : "position startpos") : null;
  const [engineStarted, setEngineStarted] = useState(false);
  const opening = openingName(history);
  const applyRef = useRef(applyMove);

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

  useEffect(() => { applyRef.current = applyMove; });
  useEffect(() => {
    if (position !== null) setEngineStarted(true);
    if (!bookMove) return;
    const timer = window.setTimeout(() => applyRef.current(bookMove), 220);
    return () => window.clearTimeout(timer);
  }, [bookMove, position, moves]);

  const engine = useStockfish(!ended && (engineStarted || position !== null), position, applyMove);
  const squares = game.board().flat();
  if (color === "b") squares.reverse();
  const files = color === "w" ? "abcdefgh" : "hgfedcba";
  const ranks = color === "w" ? "87654321" : "12345678";
  const capturedSquare = last?.captured ? (last.isEnPassant() ? `${last.to[0]}${last.from[1]}` : last.to) : null;
  const castle = last?.isKingsideCastle() ? ["h", "f"] : last?.isQueensideCastle() ? ["a", "d"] : null;
  const rookFrom = castle && last ? `${castle[0]}${last.to[1]}` : null;
  const rookTo = castle && last ? `${castle[1]}${last.to[1]}` : null;
  const status = resigned ? "Randall wins by resignation." :
    game.isCheckmate() ? (game.turn() === color ? "Randall wins." : "You won!") :
    game.isDraw() ? "It's a draw." :
    yourTurn ? "Your turn" : bookMove ? "Randall is thinking…" :
    engine.failed ? "Stockfish could not respond." :
    !engine.ready ? "Loading Stockfish…" : "Randall is thinking…";

  useEffect(() => {
    if (pending) {
      dialog.current?.showModal();
      cancel.current?.focus();
    }
  }, [pending]);

  useEffect(() => {
    if (moveList.current) moveList.current.scrollTop = moveList.current.scrollHeight;
  }, [history.length]);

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

  function confirmAction(label: string, text: string, action: () => void) {
    setOpen(false);
    if (ended) action();
    else setPending({ label, text, action });
  }

  function closeDialog() {
    dialog.current?.close();
    setPending(null);
    gear.current?.focus();
  }

  return <section className={styles.game} aria-label="Chess game">
    <div className={styles.gameHeader}>
      <div><strong>Randall</strong> <span>~1800 Elo · Chess Bot</span></div>
      <div className={styles.settings} ref={settings}>
        <button autoFocus type="button" ref={gear} className={styles.gear} aria-label="Game settings" aria-expanded={open}
          aria-controls="chess-settings" onClick={() => setOpen(!open)}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 3h4l.7 2.6 1.6.9 2.6-.7 2 3.4-1.9 1.9v1.8l1.9 1.9-2 3.4-2.6-.7-1.6.9L14 21h-4l-.7-2.6-1.6-.9-2.6.7-2-3.4L5 12.9v-1.8L3.1 9.2l2-3.4 2.6.7 1.6-.9L10 3Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
        <div className={styles.menu} id="chess-settings" aria-label="Game settings" data-open={open} inert={!open}>
          <button type="button" role="switch" aria-checked={sound} aria-label="Sound Effects" onClick={onToggleSound}>
            Sound Effects <span aria-hidden="true">{sound ? "On" : "Off"}</span>
          </button>
          <div className={styles.menuActions}>
          <button onClick={() => confirmAction("Reset Game", "Start over with the same color. The current position and move history will be cleared.", onReset)}>Reset Game</button>
          <button onClick={() => confirmAction("Change Color", "End this game and choose a different color.", onChangeColor)}>Change Color</button>
          <button disabled={ended} onClick={() => confirmAction("Resign", "Concede this game to Randall.", () => {
            setSelected(null);
            setPromotion(null);
            setResigned(true);
          })}>Resign</button>
          <button onClick={() => confirmAction("Exit Game", "End this game and return to the animated replay.", onExit)}>Exit Game</button>
          </div>
        </div>
      </div>
    </div>
    <div className={styles.gameGrid}>
      <div>
        <div ref={board} className={`proper-board ${styles.board}`} role="group" aria-label={`Chessboard, ${colorName(color)} at bottom`}>
          {squares.map((piece, index) => {
            const row = Math.floor(index / 8);
            const col = index % 8;
            const square = `${files[col]}${ranks[row]}` as Square;
            const target = legal.some((move) => move.to === square);
            const from = last?.to === square ? last.from : rookTo === square ? rookFrom : null;
            const slide = from ? {
              "--move-x": files.indexOf(from[0]) - col,
              "--move-y": ranks.indexOf(from[1]) - row,
            } as CSSProperties : undefined;
            return <button type="button" key={square} data-square={square} className={(row + col) % 2 ? "dark" : "light"}
              data-last={last?.from === square || last?.to === square} data-target={target}
              data-dragging={dragging === square} data-moving={Boolean(from)}
              data-check={piece?.type === "k" && piece.color === game.turn() && game.inCheck()}
              aria-label={piece ? `${square}, ${colorName(piece.color)} ${names[piece.type]}` : square}
              aria-pressed={selected === square} tabIndex={focusIndex === index ? 0 : -1}
              onFocus={() => setFocusIndex(index)} draggable={yourTurn && !promotion && piece?.color === color}
              onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", square);
                event.dataTransfer.effectAllowed = "move";
                const image = event.currentTarget.querySelector("img");
                if (image?.complete) event.dataTransfer.setDragImage(image, image.width / 2, image.height / 2);
                setSelected(square);
                setDragging(square);
              }}
              onDragEnd={() => setDragging(null)}
              onDragOver={(event) => { if (target) event.preventDefault(); }}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(null);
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
              {piece && <ChessPiece key={from ? history.length : piece.type} color={piece.color} type={piece.type}
                className={styles.piece} style={slide} />}
              {last?.captured && capturedSquare === square && <ChessPiece key={`capture-${history.length}`}
                color={otherColor(last.color)} type={last.captured} className={styles.captureGhost} />}
            </button>;
          })}
          {promotion && <div className={styles.promotion} role="group" aria-label="Promote pawn">
            <strong>Promote pawn</strong>
            {(["q", "r", "b", "n"] as const).map((type) => <button type="button" key={type}
              autoFocus={type === "q"} aria-label={`Promote to ${names[type]}`}
              onClick={() => { applyMove({ ...promotion, promotion: type }); board.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus(); }}><ChessPiece color={color} type={type} /></button>)}
            <button type="button" onClick={() => { setPromotion(null); board.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus(); }}>Cancel</button>
          </div>}
        </div>
        <div className={styles.player}><strong>You</strong> <span>{colorName(color)}</span></div>
      </div>
      <aside className={styles.details} aria-label="Game information">
        <p role="status" className={styles.status} data-thinking={!ended && !yourTurn && (!engine.failed || Boolean(bookMove))}
          data-ended={ended}><i aria-hidden="true" />{status}</p>
        {opening && <p key={opening} className={styles.opening}>{opening}</p>}
        {engine.failed && !ended && <button onClick={engine.retry}>Retry Engine</button>}
        <h2>Move history</h2>
        {history.length ? <ol ref={moveList} className={styles.history} aria-label="Moves in algebraic notation">
          {history.filter((_, index) => index % 2 === 0).map((move, index) =>
            <li key={index}><span>{move.san}</span><span>{history[index * 2 + 1]?.san}</span></li>)}
        </ol> : <p>No moves yet.</p>}
        <h2>Captured pieces</h2>
        {([color, color === "w" ? "b" : "w"] as const).map((player) => {
          const captured = history.filter((move) => move.color === player && move.captured);
          return <div className={styles.captures} key={player}>
            {player === color ? "You" : "Randall"}
            <span>{captured.length ? captured.map((move, index) =>
              <span className={styles.captured} key={index} role="img" aria-label={names[move.captured!]}><ChessPiece color={otherColor(player)} type={move.captured!} /></span>) : "—"}</span>
          </div>;
        })}
        {ended && <div className={styles.actions}>
          <button className={styles.primary} onClick={onReset}>Rematch <i aria-hidden="true">→</i></button>
          <button onClick={onChangeColor}>Change Color</button>
          <button onClick={onExit}>Exit Game</button>
        </div>}
        <p className={styles.credit}>
          <a href="https://github.com/nmrugg/stockfish.js/tree/f9512ef">Stockfish source</a>
          {" · "}<a href="/stockfish/Copying.txt">GPLv3 license</a>
          {" · "}<a href="/chess-pieces/NOTICE.txt">Piece artwork</a>
        </p>
      </aside>
    </div>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="chess-confirm-title"
      aria-describedby="chess-confirm-text" onCancel={(event) => { event.preventDefault(); closeDialog(); }}>
      <h2 id="chess-confirm-title">{pending?.label}</h2>
      <p id="chess-confirm-text">{pending?.text}</p>
      <div className={styles.dialogActions}>
        <button ref={cancel} onClick={closeDialog}>Cancel</button>
        <button className={styles.primary} onClick={() => { closeDialog(); pending?.action(); }}>{pending?.label}</button>
      </div>
    </dialog>
  </section>;
}
