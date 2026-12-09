"use client";

import { useEffect, useRef, useState } from "react";

const ENGINE = "/stockfish/stockfish-17.1-lite-single-03e3232.js";

export function useStockfish(active: boolean, position: string | null, onMove: (move: string) => boolean) {
  const workerRef = useRef<Worker | null>(null);
  const moveRef = useRef(onMove);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reply, setReply] = useState("");
  const request = useRef<string | null>(null);

  useEffect(() => { moveRef.current = onMove; }, [onMove]);

  useEffect(() => {
    if (!active) return;
    let worker: Worker | undefined;
    let timer: number | undefined;
    function fail() {
      window.clearTimeout(timer);
      worker?.terminate();
      workerRef.current = null;
      setReady(false);
      setFailed(true);
    }
    try {
      worker = new Worker(ENGINE);
      workerRef.current = worker;
      timer = window.setTimeout(fail, 15000);
      worker.onerror = fail;
      worker.onmessageerror = fail;
      worker.onmessage = ({ data }) => {
        if (workerRef.current !== worker) return;
        for (const line of String(data).split("\n")) {
          if (line.trim() === "uciok") {
            worker!.postMessage("setoption name UCI_LimitStrength value true");
            worker!.postMessage("setoption name UCI_Elo value 1800");
            worker!.postMessage("isready");
          } else if (line.trim() === "readyok") {
            window.clearTimeout(timer);
            setReady(true);
          } else if (line.startsWith("bestmove ") && request.current !== null) {
            const completed = request.current;
            request.current = null;
            if (moveRef.current(line.split(/\s+/)[1])) setReply(completed);
            else fail();
          }
        }
      };
      worker.postMessage("uci");
    } catch {
      fail();
    }
    return () => {
      window.clearTimeout(timer);
      if (worker) {
        worker.onmessage = null;
        worker.onerror = null;
        worker.onmessageerror = null;
        worker.terminate();
      }
      workerRef.current = null;
      request.current = null;
    };
  }, [active, attempt]);

  useEffect(() => {
    const worker = workerRef.current;
    if (!active || !ready || failed || !worker || position === null || position === reply) return;
    request.current = position;
    worker.postMessage(position);
    worker.postMessage("go depth 16 movetime 650");
    const timer = window.setTimeout(() => {
      if (request.current !== position) return;
      worker.terminate();
      workerRef.current = null;
      request.current = null;
      setReady(false);
      setFailed(true);
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [active, ready, failed, position, reply]);

  function retry() {
    setReady(false);
    setFailed(false);
    setAttempt((value) => value + 1);
  }

  return { ready, failed, retry };
}
