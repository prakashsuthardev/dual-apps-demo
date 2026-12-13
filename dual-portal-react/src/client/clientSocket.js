import { io } from "socket.io-client";

// Socket.IO connection for the signed-in client. The backend checks the token on connect
// and puts the socket in the user:<id> room. URL comes from VITE_SOCKET_URL.
export function connectClientSocket(token) {
  return io(import.meta.env.VITE_SOCKET_URL, { auth: { token } });
}
