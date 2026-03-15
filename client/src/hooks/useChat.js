import { useState, useEffect, useCallback, useRef } from 'react';

export function useChat(socket, emit, on, roomMessages = []) {
  const [messages, setMessages] = useState(roomMessages);
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimeoutRef = useRef({});

  useEffect(() => {
    setMessages(roomMessages);
  }, [roomMessages]);

  const sendMessage = useCallback((roomId, message) => {
    if (!message.trim()) return;
    emit('chat:message', { roomId, message });
  }, [emit]);

  const sendTyping = useCallback((roomId, isTyping) => {
    emit('chat:typing', { roomId, isTyping });
  }, [emit]);

  useEffect(() => {
    const unsubMsg = on('chat:message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    const unsubTyping = on('chat:typing', ({ username, isTyping }) => {
      if (isTyping) {
        setTypingUsers((prev) => [...new Set([...prev, username])]);
        // Auto clear after 3s
        clearTimeout(typingTimeoutRef.current[username]);
        typingTimeoutRef.current[username] = setTimeout(() => {
          setTypingUsers((prev) => prev.filter((u) => u !== username));
        }, 3000);
      } else {
        clearTimeout(typingTimeoutRef.current[username]);
        setTypingUsers((prev) => prev.filter((u) => u !== username));
      }
    });

    return () => {
      unsubMsg?.();
      unsubTyping?.();
    };
  }, [on]);

  return { messages, typingUsers, sendMessage, sendTyping };
}
