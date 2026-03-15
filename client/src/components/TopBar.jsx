import React, { useState } from 'react';
import { Users, MessageSquare, LogOut, Copy, Check, Globe, ChevronDown } from 'lucide-react';
import styles from './TopBar.module.css';

const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript', icon: '🟨' },
  { value: 'typescript', label: 'TypeScript', icon: '🔷' },
  { value: 'python', label: 'Python', icon: '🐍' },
  { value: 'cpp', label: 'C++', icon: '⚡' },
  { value: 'java', label: 'Java', icon: '☕' },
];

export default function TopBar({
  room, roomId, currentUser, users, connectionStatus,
  showChat, showUsers, onToggleChat, onToggleUsers,
  onLeave, onLanguageChange,
}) {
  const [copied, setCopied] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const copyRoomId = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentLang = LANGUAGES.find((l) => l.value === room?.language) || LANGUAGES[0];

  return (
    <header className={styles.topbar}>
      <div className={styles.left}>
        <div className={styles.logo}>
          <span className={styles.logoAccent}>Dev</span>Collab
        </div>
        <div className={styles.divider} />
        <div className={styles.roomInfo}>
          <span className={styles.roomName}>{room?.name || roomId}</span>
          <button className={styles.roomId} onClick={copyRoomId} title="Copy Room ID">
            <span className={styles.roomIdText}>{roomId}</span>
            {copied ? <Check size={12} /> : <Copy size={12} />}
          </button>
        </div>
      </div>

      <div className={styles.center}>
        <div className={`${styles.status} ${styles[connectionStatus]}`}>
          <span className={styles.statusDot} />
          {connectionStatus === 'connected' ? 'Live' : connectionStatus === 'connecting' ? 'Connecting…' : 'Disconnected'}
        </div>
      </div>

      <div className={styles.right}>
        {/* Language selector */}
        <div className={styles.langSelect}>
          <button className={styles.langBtn} onClick={() => setLangOpen((v) => !v)}>
            <span>{currentLang.icon}</span>
            <span>{currentLang.label}</span>
            <ChevronDown size={12} />
          </button>
          {langOpen && (
            <div className={styles.langDropdown}>
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.value}
                  className={`${styles.langOption} ${lang.value === room?.language ? styles.activeLang : ''}`}
                  onClick={() => { onLanguageChange(lang.value); setLangOpen(false); }}
                >
                  <span>{lang.icon}</span>
                  <span>{lang.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Users count */}
        <button
          className={`${styles.iconBtn} ${showUsers ? styles.active : ''}`}
          onClick={onToggleUsers}
          title="Toggle Users"
        >
          <Users size={15} />
          <span className={styles.count}>{users.length}</span>
        </button>

        {/* Chat toggle */}
        <button
          className={`${styles.iconBtn} ${showChat ? styles.active : ''}`}
          onClick={onToggleChat}
          title="Toggle Chat"
        >
          <MessageSquare size={15} />
        </button>

        {/* Leave */}
        <button className={styles.leaveBtn} onClick={onLeave} title="Leave Room">
          <LogOut size={14} />
          Leave
        </button>
      </div>
    </header>
  );
}
