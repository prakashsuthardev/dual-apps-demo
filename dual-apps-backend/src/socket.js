import { Server } from "socket.io";
import { checkClientToken } from "./middleware/verifyClient.js";

let io = null;

export function initSocket(httpServer, origin) {
  io = new Server(httpServer, { cors: { origin } });

  // Only a valid, unlocked client token (CLIENT_JWT_SECRET) may connect.
  // The socket then joins its own room, user:<id>.
  io.use(async (socket, next) => {
    try {
      const { id } = await checkClientToken(socket.handshake.auth?.token);
      socket.join(`user:${id}`);
      next();
    } catch (err) {
      next(new Error(err.status ? err.message : "Server error"));
    }
  });

  return io;
}

export function getIo() {
  return io;
}
