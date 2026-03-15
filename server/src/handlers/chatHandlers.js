module.exports = function chatHandlers(io, socket, rooms) {
  socket.on('chat:message', ({ roomId, message }) => {
    const id = roomId.toUpperCase();
    const room = rooms.get(id);
    if (!room) return;

    const user = room.users.find((u) => u.socketId === socket.id);
    if (!user) return;

    const msg = {
      id: Date.now().toString(),
      username: user.username,
      color: user.color,
      message: message.trim().slice(0, 500), // max 500 chars
      timestamp: new Date().toISOString(),
    };

    room.messages.push(msg);
    // Keep only last 200 messages
    if (room.messages.length > 200) room.messages.shift();

    io.to(id).emit('chat:message', msg);
  });

  socket.on('chat:typing', ({ roomId, isTyping }) => {
    const id = roomId.toUpperCase();
    socket.to(id).emit('chat:typing', {
      username: socket.username,
      isTyping,
    });
  });
};
