import { Chess, type Color, type Move } from "chess.js";

const preferences: { sicilian: "najdorf" | "classical"; indian: "kingsIndian" | "nimzoIndian" } = {
  sicilian: "najdorf",
  indian: "kingsIndian",
};

const sicilian = {
  najdorf: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5",
  classical: "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6 Bg5 e6",
};
const indian = {
  kingsIndian: "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5",
  nimzoIndian: "d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O",
};

// Lines are ordered by preference when multiple continuations reach the same position.
const white = [
  "d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O",
  "d4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 a6 O-O",
  "d4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 c5 O-O",
  "d4 d5 c4 e6 g3 Nf6 Bg2 Be7 Nf3 O-O O-O",
  "d4 d5 c4 e6 g3 dxc4 Bg2 Nf6 Nf3 a6 O-O",
  "d4 e6 c4 d5 g3 Nf6 Bg2 Be7 Nf3 O-O O-O",
  "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4",
  "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3",
  "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2",
  "d4 Nf6 c4 d5 cxd5 Nxd5 e4",
];
const black = [
  sicilian[preferences.sicilian],
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Bc4 e6",
  "e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7",
  "e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6",
  "e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7",
  "e4 c5 f4 d5 exd5 Nf6",
  "e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6",
  "e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6",
  "e4 c5 b3 Nc6 Bb2 e5",
  "e4 c5 b4 cxb4 a3 d5",
  indian[preferences.indian],
  ...(preferences.indian === "kingsIndian" ? [
    "d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6",
    "d4 Nf6 Nf3 g6 c4 Bg7 Nc3 O-O e4 d6",
    "d4 Nf6 c4 g6 Nc3 Bg7 Nf3 O-O e4 d6",
    "d4 Nf6 Nf3 g6 Bf4 Bg7 e3 O-O Be2 d6",
  ] : [
    "d4 Nf6 Nf3 e6 c4 b6 g3 Bb7",
    "d4 Nf6 Nf3 e6 Bf4 c5 e3 d5",
  ]),
  "d4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6",
  "d4 Nf6 Nc3 d5 Bf4 c5",
  "d4 Nf6 e3 g6 Bd3 Bg7",
];

const key = (fen: string) => fen.split(" ").slice(0, 4).join(" ");

function indexLines(lines: string[], color: Color) {
  const positions = new Map<string, string[]>();
  for (const line of lines) {
    const game = new Chess();
    for (const san of line.split(" ")) {
      const position = key(game.fen());
      const turn = game.turn();
      const move = game.move(san);
      if (turn === color) {
        const candidates = positions.get(position) ?? [];
        if (!candidates.includes(move.lan)) candidates.push(move.lan);
        positions.set(position, candidates);
      }
    }
  }
  return positions;
}

const book = { w: indexLines(white, "w"), b: indexLines(black, "b") };

export function repertoireMove(game: Chess, ply: number) {
  if (ply >= 24) return null;
  const candidates = book[game.turn()].get(key(game.fen()));
  if (!candidates) return null;
  const legal = new Set(game.moves({ verbose: true }).map((move) => move.lan));
  return candidates.find((move) => legal.has(move)) ?? null;
}

export function openingName(history: Move[]) {
  const san = history.map((move) => move.san);
  if (san[0] === "e4" && san[1] === "c5") {
    if (san[2] === "c3") return "Sicilian Defense · Alapin";
    if (san.slice(2, 5).join(" ") === "d4 cxd4 c3") return "Sicilian Defense · Smith–Morra Gambit";
    if (san[2] === "f4" || (san[2] === "Nc3" && san[4] === "f4")) return "Sicilian Defense · Grand Prix Attack";
    if (san[2] === "Nc3" && san[4] === "g3") return "Sicilian Defense · Closed Sicilian";
    const open = san.slice(2, 7).join(" ") === "Nf3 d6 d4 cxd4 Nxd4";
    if (open && san.slice(7, 10).join(" ") === "Nf6 Nc3 a6") return "Sicilian Defense · Najdorf";
    if (open && san.slice(7, 10).join(" ") === "Nf6 Nc3 Nc6") return "Sicilian Defense · Classical";
    return open ? "Sicilian Defense · Open Sicilian" : "Sicilian Defense";
  }
  const byColor = (color: Color, through: number) => history.slice(0, through)
    .filter((move) => move.color === color).map((move) => move.san);
  for (let ply = Math.min(history.length, 14); ply >= 4; ply--) {
    const w = byColor("w", ply);
    const b = byColor("b", ply);
    if (["d4", "c4", "g3"].every((move) => w.includes(move)) &&
        b.includes("d5") && b.includes("e6")) {
      if (b.includes("dxc4")) return "Catalan Opening · Open";
      if (b.includes("Be7") && b.includes("O-O")) return "Catalan Opening · Closed";
      return "Catalan Opening";
    }
    if (w.includes("d4") && w.includes("c4") && w.includes("Nc3") &&
        ["Nf6", "g6", "Bg7"].every((move) => b.includes(move)) && !b.includes("d5")) {
      return "King’s Indian Defense";
    }
  }
  return san[0] === "d4" && san[1] === "Nf6" ? "Indian Defense" : null;
}
