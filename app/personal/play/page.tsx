import type { Metadata } from "next";
import { PlayChess } from "./play-chess";

export const metadata: Metadata = {
  title: "Play Me",
  description: "Challenge Randall’s chess bot at an approximate strength of 1800 Elo.",
  alternates: { canonical: "/personal/play" },
};

export default function PlayPage() {
  return <PlayChess />;
}
