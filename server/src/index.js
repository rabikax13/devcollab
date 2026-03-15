require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const roomHandlers = require('./handlers/roomHandlers');
const editorHandlers = require('./handlers/editorHandlers');
const chatHandlers = require('./handlers/chatHandlers');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// In-memory store
const rooms = new Map();

// REST: Create room
app.post('/api/rooms', (req, res) => {
  const { roomName, language, username } = req.body;
  const roomId = uuidv4().slice(0, 8).toUpperCase();
  rooms.set(roomId, {
    id: roomId,
    name: roomName || `Room ${roomId}`,
    language: language || 'javascript',
    code: getStarterCode(language || 'javascript'),
    users: [],
    messages: [],
    createdAt: new Date().toISOString(),
  });
  res.json({ roomId, room: rooms.get(roomId) });
});

// REST: Get room info
app.get('/api/rooms/:roomId', (req, res) => {
  const room = rooms.get(req.params.roomId.toUpperCase());
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json(room);
});

// Socket.IO connection
io.on('connection', (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  roomHandlers(io, socket, rooms);
  editorHandlers(io, socket, rooms);
  chatHandlers(io, socket, rooms);

  socket.on('disconnect', () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);
    // Clean up user from all rooms
    rooms.forEach((room, roomId) => {
      const userIndex = room.users.findIndex((u) => u.socketId === socket.id);
      if (userIndex !== -1) {
        const [user] = room.users.splice(userIndex, 1);
        io.to(roomId).emit('room:user-left', { user, users: room.users });
      }
    });
  });
});

function getStarterCode(language) {
  const starters = {
    javascript: `// Welcome to DevCollab! Start coding together.
function greet(name) {
  return \`Hello, \${name}! Welcome to DevCollab.\`;
}

console.log(greet('World'));`,
    python: `# Welcome to DevCollab! Start coding together.
def greet(name):
    return f"Hello, {name}! Welcome to DevCollab."

print(greet("World"))`,
    typescript: `// Welcome to DevCollab! Start coding together.
interface User {
  name: string;
  role: string;
}

function greet(user: User): string {
  return \`Hello, \${user.name}! Role: \${user.role}\`;
}

const dev: User = { name: 'World', role: 'Developer' };
console.log(greet(dev));`,
    cpp: `// Welcome to DevCollab! Start coding together.
#include <iostream>
#include <string>

std::string greet(const std::string& name) {
    return "Hello, " + name + "! Welcome to DevCollab.";
}

int main() {
    std::cout << greet("World") << std::endl;
    return 0;
}`,
    java: `// Welcome to DevCollab! Start coding together.
public class Main {
    public static String greet(String name) {
        return "Hello, " + name + "! Welcome to DevCollab.";
    }

    public static void main(String[] args) {
        System.out.println(greet("World"));
    }
}`,
  };
  return starters[language] || starters.javascript;
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🚀 DevCollab Server running on http://localhost:${PORT}\n`);
});
