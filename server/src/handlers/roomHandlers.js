const COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9',
];

module.exports = function roomHandlers(io, socket, rooms) {
  // Join a room
  socket.on('room:join', ({ roomId, username }) => {
    const id = roomId.toUpperCase();
    const room = rooms.get(id);

    if (!room) {
      socket.emit('room:error', { message: 'Room not found. Check the room ID.' });
      return;
    }

    // Check duplicate username
    const existingUser = room.users.find(
      (u) => u.username.toLowerCase() === username.toLowerCase()
    );
    if (existingUser) {
      socket.emit('room:error', { message: 'Username already taken in this room.' });
      return;
    }

    const colorIndex = room.users.length % COLORS.length;
    const user = {
      socketId: socket.id,
      username,
      color: COLORS[colorIndex],
      joinedAt: new Date().toISOString(),
      cursor: null,
    };

    room.users.push(user);
    socket.join(id);
    socket.roomId = id;
    socket.username = username;

    // Send current room state to the joining user
    socket.emit('room:joined', {
      room: {
        id: room.id,
        name: room.name,
        language: room.language,
        code: room.code,
        users: room.users,
        messages: room.messages.slice(-50), // Last 50 messages
      },
      currentUser: user,
    });

    // Notify others
    socket.to(id).emit('room:user-joined', { user, users: room.users });

    console.log(`[Room] ${username} joined room ${id} (${room.users.length} users)`);
  });

  // Leave a room
  socket.on('room:leave', ({ roomId }) => {
    const id = roomId.toUpperCase();
    const room = rooms.get(id);
    if (!room) return;

    const userIndex = room.users.findIndex((u) => u.socketId === socket.id);
    if (userIndex !== -1) {
      const [user] = room.users.splice(userIndex, 1);
      socket.leave(id);
      io.to(id).emit('room:user-left', { user, users: room.users });
      console.log(`[Room] ${user.username} left room ${id}`);
    }
  });

  // Language change
  socket.on('room:change-language', ({ roomId, language }) => {
    const id = roomId.toUpperCase();
    const room = rooms.get(id);
    if (!room) return;

    room.language = language;
    io.to(id).emit('room:language-changed', { language, changedBy: socket.username });
  });
};
