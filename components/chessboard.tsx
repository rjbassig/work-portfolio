"use client";
import { Chess, type Color, type PieceSymbol } from "chess.js";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

const moves = "e4 d6 d4 Nf6 Nc3 g6 Be3 Bg7 Qd2 c6 f3 b5 Nge2 Nbd7 Bh6 Bxh6 Qxh6 Bb7 a3 e5 O-O-O Qe7 Kb1 a6 Nc1 O-O-O Nb3 exd4 Rxd4 c5 Rd1 Nb6 g3 Kb8 Na5 Ba8 Bh3 d5 Qf4+ Ka7 Rhe1 d4 Nd5 Nbxd5 exd5 Qd6 Rxd4 cxd4 Re7+ Kb6 Qxd4+ Kxa5 b4+ Ka4 Qc3 Qxd5 Ra7 Bb7 Rxb7 Qc4 Qxf6 Kxa3 Qxa6+ Kxb4 c3+ Kxc3 Qa1+ Kd2 Qb2+ Kd1 Bf1 Rd2 Rd7 Rxd7 Bxc4 bxc4 Qxh8 Rd3 Qa8 c3 Qa4+ Ke1 f4 f5 Kc1 Rd2 Qa7".split(" ");
export function ChessPiece({ color, type, className, style }: { color: Color; type: PieceSymbol; className?: string; style?: CSSProperties }) {
  return <img src={`/chess-pieces/${color}${type.toUpperCase()}.svg`} width="45" height="45"
    draggable={false} alt="" className={className} style={style} />;
}
function positionAt(index: number) { const chess = new Chess(); moves.slice(0, index).forEach((move) => chess.move(move)); return chess.board(); }
export function Chessboard({ overlay, suspended, dimmed }: { overlay?: ReactNode; suspended: boolean; dimmed: boolean }) {
  const [moveIndex, setMoveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const board = useMemo(() => positionAt(moveIndex), [moveIndex]);
  const paused = suspended || dimmed;
  useEffect(() => {
    if (!playing || paused) return;
    const id = window.setTimeout(() => setMoveIndex((index) => index >= moves.length ? 0 : index + 1), moveIndex >= moves.length ? 2400 : 1200);
    return () => window.clearTimeout(id);
  }, [moveIndex, playing, paused]);

  if (suspended) return null;
  const step = (delta: number) => setMoveIndex((index) => Math.max(0, Math.min(moves.length, index + delta)));
  return <div aria-label="Chess game replay">
    <div className="proper-board" role={dimmed ? undefined : "img"} aria-label={`Chess position after ${moveIndex} half moves`}>
      {board.flat().map((piece, index) => <span aria-hidden="true" className={(Math.floor(index / 8) + index % 8) % 2 ? "dark" : "light"} key={index}>
        {piece && <ChessPiece color={piece.color} type={piece.type} style={{ width: "82%", height: "auto" }} />}
      </span>)}
      {overlay}
    </div>
    <div className="game-controls" inert={paused}>
      <button onClick={() => setPlaying((value) => !value)}>{playing ? "pause" : "play"}</button>
      <button onClick={() => { setMoveIndex(0); setPlaying(false); }}>restart</button>
      <button onClick={() => step(-1)} disabled={moveIndex === 0}>previous</button>
      <button onClick={() => step(1)} disabled={moveIndex === moves.length}>next</button>
      <span>{moveIndex} / {moves.length}</span><em>{moveIndex ? moves[moveIndex - 1] : "start"}</em>
    </div>
  </div>;
}
