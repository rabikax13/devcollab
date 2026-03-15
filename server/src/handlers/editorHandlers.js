module.exports = function editorHandlers(io, socket, rooms) {
  // Code change (broadcast to all in room except sender)
  socket.on('editor:code-change', ({ roomId, code, delta }) => {
    const id = roomId.toUpperCase();
    const room = rooms.get(id);
    if (!room) return;

    room.code = code;
    // Broadcast change with delta info for efficient patching
    socket.to(id).emit('editor:code-update', { code, delta, from: socket.username });
  });

  // Cursor position update
  socket.on('editor:cursor-move', ({ roomId, cursor }) => {
    const id = roomId.toUpperCase();
    const room = rooms.get(id);
    if (!room) return;

    const user = room.users.find((u) => u.socketId === socket.id);
    if (user) {
      user.cursor = cursor;
      socket.to(id).emit('editor:cursor-update', {
        socketId: socket.id,
        username: socket.username,
        cursor,
        color: user.color,
      });
    }
  });

  // Selection update
  socket.on('editor:selection-change', ({ roomId, selection }) => {
    const id = roomId.toUpperCase();
    const room = rooms.get(id);
    if (!room) return;

    const user = room.users.find((u) => u.socketId === socket.id);
    if (user) {
      socket.to(id).emit('editor:selection-update', {
        socketId: socket.id,
        username: socket.username,
        selection,
        color: user.color,
      });
    }
  });

  // Request full sync (for late joiners or reconnects)
  socket.on('editor:request-sync', ({ roomId }) => {
    const id = roomId.toUpperCase();
    const room = rooms.get(id);
    if (!room) return;

    socket.emit('editor:full-sync', { code: room.code, language: room.language });
  });
};
