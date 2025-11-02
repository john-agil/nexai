
import { io } from "socket.io-client";

const socket = io("https://nexaibacke.mernsolution.com", {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000, 
});

export default socket;


// import { io } from "socket.io-client";

// const socket = io("http://localhost:8080", {
//   autoConnect: true,
//   reconnection: true,
//   reconnectionAttempts: 5,
//   reconnectionDelay: 1000,
//   reconnectionDelayMax: 5000, 
// });

// export default socket;




