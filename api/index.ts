import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import "dotenv/config";

const app = express();

const origins = (process.env.ORIGIN ?? "")
  .split(",")
  .map(o => o.trim());

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: origins,
    methods: ["GET", "POST"],
    credentials: true
  }
});

const port = Number(process.env.PORT) || 10000;

httpServer.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

const peers: Record<string, any> = {};

io.on("connection", (socket) => {
  peers[socket.id] = {};

  socket.emit("introduction", Object.keys(peers));
  socket.broadcast.emit("newUserConnected", socket.id);

  console.log(
    "Peer joined with ID",
    socket.id,
    "- Total:",
    io.engine.clientsCount
  );

  socket.on("signal", (to, from, data) => {
    if (peers[to]) {
      io.to(to).emit("signal", to, from, data);
    }
  });

  socket.on("disconnect", () => {
    delete peers[socket.id];
    io.emit("userDisconnected", socket.id);

    console.log(
      "Peer disconnected",
      socket.id,
      "- Total:",
      io.engine.clientsCount
    );
  });
});
