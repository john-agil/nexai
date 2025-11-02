const emitUserUpdate = (email, topic, data) => {
  const room = `${topic}-${email}`;
  global._io.to(room).emit("userUpdated", data);
};
export { emitUserUpdate };

