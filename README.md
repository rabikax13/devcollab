# DevCollab — Real-time Collaborative Code Editor

A production-ready collaborative code editor where multiple developers can write code together in real time — with live cursors, team chat, and multi-language support.

---

## 🚀 Quick Start

```bash
# 1. Install all dependencies
npm run install:all

# 2. Start both server and client
npm run dev

# Client → http://localhost:5173
# Server → http://localhost:3001
```

---

## 📁 Folder Structure

```
devcollab/
├── package.json                  # Root: concurrently runs both
│
├── client/                       # React + Vite frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── src/
│       ├── main.jsx              # Entry point
│       ├── App.jsx               # Router
│       ├── pages/
│       │   ├── HomePage.jsx      # Create / Join room UI
│       │   ├── HomePage.module.css
│       │   ├── EditorPage.jsx    # Main editor layout
│       │   └── EditorPage.module.css
│       ├── components/
│       │   ├── TopBar.jsx        # Header: room info, lang select, controls
│       │   ├── TopBar.module.css
│       │   ├── Sidebar.jsx       # User list with live avatars
│       │   ├── Sidebar.module.css
│       │   ├── EditorPanel.jsx   # Monaco editor + real-time sync
│       │   ├── EditorPanel.module.css
│       │   ├── ChatPanel.jsx     # Real-time team chat
│       │   ├── ChatPanel.module.css
│       │   ├── JoinModal.jsx     # Join room modal
│       │   └── JoinModal.module.css
│       ├── hooks/
│       │   ├── useSocket.js      # Socket.IO connection hook
│       │   ├── useRoom.js        # Room state management hook
│       │   └── useChat.js        # Chat state management hook
│       └── styles/
│           └── global.css        # Design tokens + global styles
│
└── server/                       # Node.js + Express + Socket.IO backend
    ├── package.json
    ├── .env
    └── src/
        ├── index.js              # Server entry: Express + Socket.IO setup
        └── handlers/
            ├── roomHandlers.js   # Join/leave/language events
            ├── editorHandlers.js # Code sync, cursor, selection events
            └── chatHandlers.js   # Chat message + typing events
```

---

## 🛠 Tech Stack

| Layer | Technology | Why |
|---|---|---|
| **Frontend** | React 18 + Vite | Fast HMR, modern React patterns |
| **Editor** | Monaco Editor (`@monaco-editor/react`) | Same engine as VS Code |
| **Routing** | React Router v6 | Client-side navigation |
| **Real-time** | Socket.IO (client + server) | WebSocket abstraction with fallbacks |
| **HTTP Client** | Axios | Room creation API calls |
| **Backend** | Node.js + Express | Lightweight REST + Socket.IO host |
| **State** | In-memory Map | Fast, simple for demo scale |
| **Styling** | CSS Modules + CSS Variables | Scoped styles, zero runtime |
| **Icons** | Lucide React | Consistent, tree-shakeable icons |
| **Build** | Vite | Sub-second HMR, optimized builds |
| **Dev** | Concurrently + Nodemon | Run both servers with one command |

---

## ✨ Features

- **Real-time code sync** — every keystroke is broadcast via WebSockets to all room members
- **Live cursors** — remote users' cursor positions appear as colored markers in Monaco
- **Selection sharing** — highlights what other users have selected
- **Team chat** — persistent chat with typing indicators and avatars
- **Language switching** — JS, TypeScript, Python, C++, Java with Monaco syntax highlighting
- **Room system** — create rooms with unique IDs, share link or code to invite
- **Reconnection** — auto-reconnects and re-syncs on network interruption
- **Collision-safe usernames** — server rejects duplicate names in same room

---

## 🎤 Interview Talking Points

### "Tell me about this project"

*DevCollab is a real-time collaborative code editor built with React, Node.js, and Socket.IO. The core challenge was synchronizing editor state across multiple clients instantly while keeping the UX smooth. I used Monaco Editor — the same engine powering VS Code — as the foundation, then built a WebSocket layer on top for real-time broadcasting.*

---

### Architecture & Design Decisions

**Q: Why Socket.IO instead of raw WebSockets?**

Socket.IO gives you automatic reconnection, room/namespace management, and transport fallback (WebSocket → long-polling) out of the box. For a collaborative tool where dropped connections = lost work, that reliability matters more than saving a few KB.

**Q: How does real-time sync work?**

1. User types in Monaco → `onDidChangeModelContent` fires
2. Client emits `editor:code-change` with the full code + delta (changed ranges)
3. Server stores the new code in an in-memory Map, broadcasts to all room members via `socket.to(roomId).emit()`
4. Remote clients receive the update, check if the value differs from their current editor state, set `isRemoteChange = true` to suppress re-broadcasting, then call `editor.setValue()`

**Q: How do you prevent edit loops / echo?**

A `isRemoteChange` ref flag on the client. When we apply a remote update, we set the flag to `true` before calling `setValue`, then back to `false` after. The `onDidChangeModelContent` handler checks this flag and skips emitting if it's set.

**Q: How are live cursors implemented?**

Monaco has a `createDecorationsCollection` API. When a remote cursor event arrives, we use `monaco.Range` to create a decoration at that line/column, with a CSS class injected dynamically per user color. The label (username) is rendered as a `before` inline decoration above the cursor position.

**Q: What's the data model for rooms?**

Rooms live in a `Map<roomId, RoomObject>` in server memory. Each room has: id, name, language, current code (string), users array, and message history (capped at 200). This is intentionally simple — for production you'd swap this for Redis (for multi-server scaling) and a DB for persistence.

**Q: How does the typing indicator work?**

When a user types in the chat input, the client emits `chat:typing` with `isTyping: true`. The server broadcasts this to other room members. On the receiving end, a `setTimeout` auto-clears the indicator after 3 seconds if no further typing events arrive — preventing stuck "is typing" states.

---

### Scalability & Production Considerations

**Q: How would you scale this beyond one server?**

Current limitation: rooms are stored in-memory on one Node process, so Socket.IO can only broadcast within that process. To scale horizontally:

1. **Redis Pub/Sub adapter** (`@socket.io/redis-adapter`) — lets multiple Node instances share Socket.IO events
2. **Redis for room state** — move the in-memory Map to Redis so all instances can read/write room data
3. **Sticky sessions** or a load balancer that routes by room ID — so users in the same room hit the same server instance
4. **Database** (PostgreSQL / MongoDB) — persist code snapshots, chat history, room metadata

**Q: What about conflict resolution with concurrent edits?**

Right now we use last-write-wins — whichever client's change arrives at the server last wins. This can cause cursor jumps when two users type simultaneously.

Production solutions:
- **Operational Transformation (OT)** — Google Docs approach; transforms concurrent ops so they can be merged
- **CRDTs** (e.g., Yjs, Automerge) — conflict-free replicated data types that mathematically guarantee convergence without a central authority. Yjs + Monaco + Socket.IO is a production-proven stack used by tools like Gitpod.

**Q: How would you add authentication?**

1. Add JWT-based auth: user logs in, gets a token, sends it as a Socket.IO auth header
2. Middleware on the server validates the token before allowing room operations
3. Replace username strings with user IDs from the auth system

---

### React Patterns Used

- **Custom hooks** — `useSocket`, `useRoom`, `useChat` encapsulate all side effects and socket logic, keeping page components clean
- **CSS Modules** — scoped styles per component, zero class collisions
- **Refs for mutable values** — `isRemoteChange`, `editorRef`, `decorationsRef` use refs (not state) since they don't need to trigger re-renders
- **useCallback** for socket emitters — prevents unnecessary re-subscriptions in effects

---

### What I'd Add Next

1. **Yjs CRDT integration** for true conflict-free concurrent editing
2. **Code execution** (sandboxed via Judge0 or Docker) — run Python/JS in the browser
3. **Room persistence** — save sessions to a database, reload code on rejoin
4. **GitHub integration** — open a file from a repo, commit changes back
5. **Video/audio** via WebRTC — pair programming with voice
6. **Vim/Emacs keybindings** in Monaco
7. **Diff view** — see what changed since you last looked

---

## 📝 Environment Variables

**Server (`server/.env`)**
```
PORT=3001
CLIENT_URL=http://localhost:5173
```

**Client** (create `client/.env`)
```
VITE_SERVER_URL=http://localhost:3001
```
