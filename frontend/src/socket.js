import { io } from "socket.io-client";

// backend URL (abhi local development)
const socket = io("http://localhost:5000", {
  autoConnect: false, // important (better control)
  transports: ["websocket"],
});

export default socket;