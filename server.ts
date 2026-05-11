import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  const PORT = 3000;

  // Tic Tac Toe Game State
  // Map of roomId -> GameState
  const games = new Map();

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join-room", (roomId) => {
      const room = io.sockets.adapter.rooms.get(roomId);
      const numClients = room ? room.size : 0;

      if (numClients < 2) {
        socket.join(roomId);
        const playerSymbol = numClients === 0 ? "X" : "O";
        socket.emit("player-assignment", playerSymbol);
        
        console.log(`User ${socket.id} joined room ${roomId} as ${playerSymbol}`);

        if (numClients === 1) {
          io.to(roomId).emit("game-start", {
            board: Array(9).fill(null),
            turn: "X",
            players: 2
          });
          games.set(roomId, { board: Array(9).fill(null), turn: "X" });
        }
      } else {
        socket.emit("error", "Room is full");
      }
    });

    socket.on("make-move", ({ roomId, index, symbol }) => {
      const game = games.get(roomId);
      if (game && game.turn === symbol && game.board[index] === null) {
        game.board[index] = symbol;
        game.turn = symbol === "X" ? "O" : "X";
        
        io.to(roomId).emit("move-made", {
          board: game.board,
          turn: game.turn
        });

        const winner = calculateWinner(game.board);
        if (winner) {
          io.to(roomId).emit("game-over", { winner });
          games.delete(roomId);
        } else if (game.board.every((cell: string | null) => cell !== null)) {
          io.to(roomId).emit("game-over", { winner: "draw" });
          games.delete(roomId);
        }
      }
    });

    socket.on("reset-game", (roomId) => {
      const game = { board: Array(9).fill(null), turn: "X" };
      games.set(roomId, game);
      io.to(roomId).emit("game-reset", game);
    });

    socket.on("disconnecting", () => {
      for (const roomId of socket.rooms) {
        if (roomId !== socket.id) {
          socket.to(roomId).emit("player-left");
          games.delete(roomId);
        }
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });

  function calculateWinner(squares: (string | null)[]) {
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return squares[a];
      }
    }
    return null;
  }

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
