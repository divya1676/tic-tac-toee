/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  Circle, 
  RefreshCw, 
  Users, 
  Copy, 
  Check, 
  LayoutGrid,
  Gamepad2,
  ArrowRight
} from "lucide-react";

// Initialize socket outside component to avoid multiple connections
const socket: Socket = io();

type Player = "X" | "O" | null;
type GameStatus = "waiting" | "playing" | "finished" | "draw";

export default function App() {
  const [roomId, setRoomId] = useState("");
  const [inRoom, setInRoom] = useState(false);
  const [symbol, setSymbol] = useState<Player>(null);
  const [board, setBoard] = useState<Player[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<Player>("X");
  const [winner, setWinner] = useState<Player | "draw" | null>(null);
  const [numPlayers, setNumPlayers] = useState(0);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const joinRoom = (id: string) => {
    if (!id.trim()) return;
    socket.emit("join-room", id);
    setRoomId(id);
    setError("");
  };

  const createRoom = () => {
    const newRoomId = Math.random().toString(36).substring(2, 9);
    joinRoom(newRoomId);
  };

  const makeMove = (index: number) => {
    if (board[index] || winner || turn !== symbol || numPlayers < 2) return;
    socket.emit("make-move", { roomId, index, symbol });
  };

  const resetGame = () => {
    socket.emit("reset-game", roomId);
  };

  useEffect(() => {
    socket.on("player-assignment", (assignedSymbol: Player) => {
      setSymbol(assignedSymbol);
      setInRoom(true);
    });

    socket.on("game-start", (data: { board: Player[]; turn: Player; players: number }) => {
      setBoard(data.board);
      setTurn(data.turn);
      setNumPlayers(data.players);
      setWinner(null);
    });

    socket.on("move-made", (data: { board: Player[]; turn: Player }) => {
      setBoard(data.board);
      setTurn(data.turn);
    });

    socket.on("game-over", (data: { winner: Player | "draw" }) => {
      setWinner(data.winner);
    });

    socket.on("game-reset", (data: { board: Player[]; turn: Player }) => {
      setBoard(data.board);
      setTurn(data.turn);
      setWinner(null);
    });

    socket.on("player-left", () => {
      setError("Opponent disconnected. Session terminated.");
      setNumPlayers(1);
      setWinner(null);
    });

    socket.on("error", (msg: string) => {
      setError(msg);
    });

    return () => {
      socket.off("player-assignment");
      socket.off("game-start");
      socket.off("move-made");
      socket.off("game-over");
      socket.off("game-reset");
      socket.off("error");
    };
  }, [roomId]);

  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!inRoom) {
    return (
      <div className="min-h-screen bg-natural-bg text-natural-text flex items-center justify-center p-4 font-serif selection:bg-natural-moss/20">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-natural-secondary p-12 rounded-[3rem] shadow-2xl shadow-natural-moss/5 border border-natural-border"
        >
          <div className="mb-12 text-center">
            <h1 className="text-5xl font-light tracking-tight text-natural-moss mb-2">Silvan</h1>
            <p className="text-[10px] uppercase tracking-[0.3em] font-sans opacity-60">Tactical Board Game</p>
          </div>

          <div className="space-y-10">
            <div className="grid gap-3">
              <h2 className="text-[10px] uppercase font-sans font-bold tracking-widest text-natural-moss/60 ml-1">Initiate Session</h2>
              <button 
                onClick={createRoom}
                className="w-full bg-natural-moss text-white p-5 rounded-full flex items-center justify-between transition-all group hover:bg-natural-moss/90 hover:shadow-xl hover:shadow-natural-moss/20"
              >
                <span className="font-sans text-xs tracking-widest uppercase ml-4">Generate Secure Room</span>
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            </div>

            <div className="grid gap-4">
              <h2 className="text-[10px] uppercase font-sans font-bold tracking-widest text-natural-moss/60 ml-1">Joint Active Node</h2>
              <div className="flex gap-2 p-1.5 bg-white rounded-full border border-natural-border shadow-inner">
                <input 
                  type="text" 
                  placeholder="ROOM CODE"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="flex-1 bg-transparent border-none focus:outline-none px-6 font-sans text-sm tracking-widest uppercase"
                />
                <button 
                  onClick={() => joinRoom(roomId)}
                  className="bg-natural-earth text-white px-8 py-3 rounded-full font-sans text-xs uppercase tracking-widest transition-all hover:bg-natural-earth/90 active:scale-95"
                >
                  Join
                </button>
              </div>
              {error && <p className="text-red-500 text-[11px] font-sans text-center uppercase tracking-wider">{error}</p>}
            </div>
          </div>

          <p className="mt-16 text-natural-moss/40 text-[9px] text-center font-sans uppercase tracking-[0.2em]">
            Distributed Multiplayer Protocol // v1.0.4
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-natural-bg text-natural-text flex font-serif overflow-hidden">
      {/* Left Sidebar */}
      <aside className="hidden lg:flex w-80 border-r border-natural-border flex-col p-10 bg-natural-secondary">
        <div className="mb-12">
          <h1 className="text-4xl font-light tracking-tight mb-1 text-natural-moss">Silvan</h1>
          <p className="text-[10px] uppercase tracking-widest opacity-60 font-sans">Tactical Board Game</p>
        </div>

        <div className="space-y-10 flex-grow">
          <div className="space-y-6">
            <div className="flex justify-between items-end border-b border-natural-border pb-2">
              <span className="text-[10px] uppercase tracking-widest font-sans opacity-60">You ({symbol})</span>
              <span className={`text-2xl italic ${symbol === 'X' ? 'text-natural-moss' : 'text-natural-earth'}`}>Active</span>
            </div>
            <div className="flex justify-between items-end border-b border-natural-border pb-2">
              <span className="text-[10px] uppercase tracking-widest font-sans opacity-60">Opponent</span>
              <span className={`text-2xl italic ${symbol === 'X' ? 'text-natural-earth' : 'text-natural-moss'} opacity-40`}>
                {numPlayers < 2 ? 'Waiting...' : 'Connected'}
              </span>
            </div>
          </div>

          <div className="bg-natural-bg p-8 rounded-[2.5rem] border border-natural-border/50 shadow-sm">
            <div className="text-[10px] uppercase tracking-[0.2em] opacity-50 mb-6 font-sans text-center">Session Metrics</div>
            <div className="flex justify-around items-center">
              <div className="text-center">
                <div className="text-4xl font-light text-natural-moss">{symbol === 'X' ? 'X' : 'O'}</div>
                <div className="text-[9px] uppercase font-sans mt-2 tracking-widest">Player</div>
              </div>
              <div className="w-px h-12 bg-natural-border"></div>
              <div className="text-center">
                <div className="text-4xl font-light text-natural-moss">{numPlayers}</div>
                <div className="text-[9px] uppercase font-sans mt-2 tracking-widest">Nodes</div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="text-[11px] uppercase tracking-widest font-sans opacity-60 ml-2">Node connection</div>
            <div className="flex items-center gap-3 py-3 px-5 bg-white/40 rounded-full border border-white/60">
              <div className={`w-2 h-2 rounded-full ${numPlayers < 2 ? 'bg-orange-400' : 'bg-green-600'} animate-pulse`}></div>
              <span className="text-[11px] font-sans tracking-wide uppercase">Room: <span className="font-bold">{roomId}</span></span>
              <button 
                onClick={copyRoomId}
                className="ml-auto text-natural-moss/40 hover:text-natural-moss transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-auto">
          <button 
            onClick={copyRoomId}
            className="w-full py-4 bg-natural-moss text-white rounded-full font-sans text-[10px] tracking-widest uppercase hover:bg-natural-moss/90 transition-all active:scale-95 shadow-lg shadow-natural-moss/10"
          >
            Invite Colleague
          </button>
        </div>
      </aside>

      {/* Main Game Area */}
      <main className="flex-grow flex flex-col items-center justify-center relative p-8">
        <header className="lg:hidden absolute top-6 left-6 right-6 flex justify-between items-center bg-natural-secondary/80 backdrop-blur p-4 rounded-2xl border border-natural-border">
           <h1 className="text-xl font-light tracking-tight text-natural-moss">Silvan</h1>
           <div className="flex items-center gap-2">
             <div className={`w-2 h-2 rounded-full ${numPlayers < 2 ? 'bg-orange-400' : 'bg-green-600'}`}></div>
             <span className="text-[10px] font-sans font-bold uppercase tracking-widest opacity-60">ID: {roomId}</span>
           </div>
        </header>

        <div className="absolute top-10 right-10 hidden md:flex items-center gap-6">
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-widest font-sans opacity-60">
              {winner ? 'Outcome' : 'Current Status'}
            </div>
            <div className="text-lg italic">
              {winner ? (winner === 'draw' ? 'Node Stalled' : `${winner === symbol ? 'Victory' : 'Remote Victory'}`) : (numPlayers < 2 ? 'Handshake Required' : `${turn === symbol ? "Your Move (" + symbol + ")" : "Remote Move (" + turn + ")"}`)}
            </div>
          </div>
          <div className={`w-12 h-12 rounded-full border-2 border-natural-border flex items-center justify-center font-bold text-xl italic ${turn === 'X' ? 'text-natural-moss' : 'text-natural-earth'}`}>
             {turn}
          </div>
        </div>

        <div className="mb-12 md:hidden text-center mt-20">
          <h2 className="text-3xl font-light italic">
            {winner ? (winner === 'draw' ? 'Draw' : `${winner} wins`) : (numPlayers < 2 ? 'Waiting...' : `${turn === symbol ? "Your Turn" : "Remote Move"}`)}
          </h2>
        </div>

        {/* Game Grid */}
        <div className="relative">
          <div className="grid grid-cols-3 gap-4 md:gap-6 p-4 md:p-6 bg-natural-secondary/50 rounded-[3rem] border border-natural-border/30 backdrop-blur-sm">
            {board.map((cell, i) => (
              <motion.button
                key={i}
                whileHover={!cell && turn === symbol && numPlayers === 2 ? { scale: 0.98, backgroundColor: "rgba(255, 255, 255, 0.8)" } : {}}
                whileTap={!cell && turn === symbol && numPlayers === 2 ? { scale: 0.95 } : {}}
                onClick={() => makeMove(i)}
                className={`w-24 h-24 md:w-32 md:h-32 flex items-center justify-center rounded-[1.5rem] md:rounded-3xl transition-all shadow-sm
                  ${cell ? "bg-white" : "bg-white/40 cursor-pointer hover:bg-white"}
                  ${!cell && turn === symbol && numPlayers === 2 ? "" : "cursor-default"}
                  ${winner && "opacity-50"}
                `}
                disabled={!!cell || !!winner || turn !== symbol || numPlayers < 2}
              >
                <AnimatePresence>
                  {cell === "X" && (
                    <motion.span
                      initial={{ scale: 0, rotate: -15, opacity: 0 }}
                      animate={{ scale: 1, rotate: 0, opacity: 1 }}
                      className="text-5xl md:text-6xl font-light text-natural-moss italic"
                    >
                      X
                    </motion.span>
                  )}
                  {cell === "O" && (
                    <motion.span
                      initial={{ scale: 0, scaleY: 0, opacity: 0 }}
                      animate={{ scale: 1, scaleY: 1, opacity: 1 }}
                      className="text-5xl md:text-6xl font-light text-natural-earth italic"
                    >
                      O
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            ))}
          </div>

          <AnimatePresence>
            {winner && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none"
              >
                <div className="bg-white/90 backdrop-blur-md p-10 rounded-[3rem] border border-natural-border shadow-2xl flex flex-col items-center gap-6 pointer-events-auto">
                    <h2 className="text-5xl font-light text-natural-moss tracking-tight italic">
                      {winner === 'draw' ? 'Equality' : `${winner} Prevails`}
                    </h2>
                    <button 
                      onClick={resetGame}
                      className="bg-natural-moss text-white px-10 py-4 rounded-full font-sans text-xs uppercase tracking-[0.3em] hover:bg-natural-moss/90 transition-all active:scale-95"
                    >
                      Re-calibrate Grid
                    </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-16 flex flex-wrap justify-center gap-8 md:gap-12 text-natural-text/40 uppercase tracking-[0.3em] text-[10px] font-sans">
          <span className="flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${numPlayers === 2 ? 'bg-green-600' : 'bg-orange-400'}`}></div>
            Local Connection {numPlayers === 2 ? 'Stable' : 'Unstable'}
          </span>
          <span>Latency 24ms</span>
          <span>Spectators Layer 0</span>
        </div>
      </main>

      {/* Decorative Blur Elements */}
      <div className="absolute bottom-[-100px] left-[-100px] w-80 h-80 bg-natural-moss/5 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute top-[-50px] right-[-50px] w-64 h-64 bg-natural-earth/5 rounded-full blur-[80px] pointer-events-none"></div>
    </div>
  );
}

