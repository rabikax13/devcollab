import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';
import { useRoom } from '../hooks/useRoom';
import { useChat } from '../hooks/useChat';
import EditorPanel from '../components/EditorPanel';
import ChatPanel from '../components/ChatPanel';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import JoinModal from '../components/JoinModal';
import styles from './EditorPage.module.css';

export default function EditorPage() {
  useEffect(() => {
    document.body.classList.add('editor-page');
    return () => document.body.classList.remove('editor-page');
  }, []);
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const usernameFromUrl = searchParams.get('username');

  const { socket, emit, on } = useSocket();
  const { room, setRoom, currentUser, users, error, setError, isConnected, joinRoom, leaveRoom, changeLanguage } = useRoom(socket, emit, on);
  const { messages, typingUsers, sendMessage, sendTyping } = useChat(socket, emit, on, room?.messages);

  const [showChat, setShowChat] = useState(true);
  const [showUsers, setShowUsers] = useState(true);
  const [pendingUsername, setPendingUsername] = useState(usernameFromUrl || '');
  const [hasJoined, setHasJoined] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connecting');

  // Wait for socket connection then auto-join
  useEffect(() => {
    const sock = socket.current;
    if (!sock) return;

    const onConnect = () => {
      setSocketReady(true);
      setConnectionStatus('connected');
    };
    const onDisconnect = () => {
      setConnectionStatus('disconnected');
    };
    const onReconnect = () => {
      setConnectionStatus('connected');
      if (hasJoined && currentUser) {
        joinRoom(roomId, currentUser.username);
      }
    };

    sock.on('connect', onConnect);
    sock.on('disconnect', onDisconnect);
    sock.on('reconnect', onReconnect);

    if (sock.connected) {
      setSocketReady(true);
      setConnectionStatus('connected');
    }

    return () => {
      sock.off('connect', onConnect);
      sock.off('disconnect', onDisconnect);
      sock.off('reconnect', onReconnect);
    };
  }, [socket.current]);

  // Auto-join if username in URL
  useEffect(() => {
    if (socketReady && !hasJoined && usernameFromUrl) {
      joinRoom(roomId, usernameFromUrl);
      setHasJoined(true);
    }
  }, [socketReady, usernameFromUrl]);

  useEffect(() => {
    if (isConnected) setHasJoined(true);
  }, [isConnected]);

  const handleManualJoin = (username) => {
    setPendingUsername(username);
    joinRoom(roomId, username);
    setHasJoined(true);
  };

  const handleLeave = () => {
    leaveRoom(roomId);
    navigate('/');
  };

  const handleLanguageChange = (lang) => {
    changeLanguage(roomId, lang);
    setRoom((prev) => prev ? { ...prev, language: lang } : prev);
  };

  // Show join modal if no username provided
  if (!hasJoined && !usernameFromUrl) {
    return <JoinModal roomId={roomId} onJoin={handleManualJoin} error={error} />;
  }

  if (!isConnected && !error) {
    return (
      <div className={styles.loading}>
        <div className={styles.loadingSpinner} />
        <p>Connecting to room <strong>{roomId}</strong>…</p>
      </div>
    );
  }

  if (error && !isConnected) {
    return (
      <div className={styles.errorPage}>
        <div className={styles.errorCard}>
          <span className={styles.errorIcon}>⚠️</span>
          <h2>Could not join room</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/')}>← Back to Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      <TopBar
        room={room}
        roomId={roomId}
        currentUser={currentUser}
        users={users}
        connectionStatus={connectionStatus}
        showChat={showChat}
        showUsers={showUsers}
        onToggleChat={() => setShowChat((v) => !v)}
        onToggleUsers={() => setShowUsers((v) => !v)}
        onLeave={handleLeave}
        onLanguageChange={handleLanguageChange}
      />
      <div className={styles.body}>
        {showUsers && (
          <Sidebar users={users} currentUser={currentUser} />
        )}
        <EditorPanel
          roomId={roomId}
          language={room?.language || 'javascript'}
          initialCode={room?.code || ''}
          currentUser={currentUser}
          emit={emit}
          on={on}
        />
        {showChat && (
          <ChatPanel
            roomId={roomId}
            messages={messages}
            typingUsers={typingUsers}
            currentUser={currentUser}
            onSend={sendMessage}
            onTyping={sendTyping}
          />
        )}
      </div>
    </div>
  );
}
