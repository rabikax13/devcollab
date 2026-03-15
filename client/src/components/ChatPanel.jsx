import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send } from 'lucide-react';
import styles from './ChatPanel.module.css';

export default function ChatPanel({ roomId, messages, typingUsers, currentUser, onSend, onTyping }) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const [isTyping, setIsTyping] = useState(false);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const msg = input.trim();
    if (!msg) return;
    onSend(roomId, msg);
    setInput('');
    stopTyping();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startTyping = () => {
    if (!isTyping) {
      setIsTyping(true);
      onTyping(roomId, true);
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(stopTyping, 2500);
  };

  const stopTyping = () => {
    setIsTyping(false);
    onTyping(roomId, false);
    clearTimeout(typingTimeoutRef.current);
  };

  const handleChange = (e) => {
    setInput(e.target.value);
    if (e.target.value) startTyping();
    else stopTyping();
  };

  const otherTyping = typingUsers.filter((u) => u !== currentUser?.username);

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <span>Team Chat</span>
        <span className={styles.msgCount}>{messages.length}</span>
      </div>

      <div className={styles.messages}>
        {messages.length === 0 && (
          <div className={styles.empty}>
            <span>💬</span>
            <p>No messages yet.<br />Say hello to your team!</p>
          </div>
        )}
        {messages.map((msg, i) => {
          const isMe = msg.username === currentUser?.username;
          const prevMsg = messages[i - 1];
          const isContinuation = prevMsg && prevMsg.username === msg.username;

          return (
            <div
              key={msg.id}
              className={`${styles.message} ${isMe ? styles.me : ''} ${isContinuation ? styles.continuation : ''} animate-fade-in`}
            >
              {!isContinuation && (
                <div className={styles.msgMeta}>
                  <span className={styles.avatar} style={{ background: msg.color }}>
                    {msg.username[0].toUpperCase()}
                  </span>
                  <span className={styles.username} style={{ color: msg.color }}>
                    {isMe ? 'You' : msg.username}
                  </span>
                  <span className={styles.time}>{formatTime(msg.timestamp)}</span>
                </div>
              )}
              <div className={`${styles.bubble} ${isContinuation ? styles.continuationBubble : ''}`}>
                {msg.message}
              </div>
            </div>
          );
        })}

        {otherTyping.length > 0 && (
          <div className={styles.typing}>
            <div className={styles.typingDots}>
              <span /><span /><span />
            </div>
            <span>{otherTyping.join(', ')} {otherTyping.length === 1 ? 'is' : 'are'} typing…</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className={styles.inputArea}>
        <textarea
          className={styles.input}
          placeholder="Message your team…"
          value={input}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          rows={1}
          maxLength={500}
        />
        <button
          className={styles.sendBtn}
          onClick={handleSend}
          disabled={!input.trim()}
          title="Send message"
        >
          <Send size={14} />
        </button>
      </div>
    </aside>
  );
}

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
