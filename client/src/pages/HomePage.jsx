import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import styles from './HomePage.module.css';

const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript', icon: '🟨' },
  { value: 'typescript', label: 'TypeScript', icon: '🔷' },
  { value: 'python', label: 'Python', icon: '🐍' },
  { value: 'cpp', label: 'C++', icon: '⚡' },
  { value: 'java', label: 'Java', icon: '☕' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('create'); // 'create' | 'join'
  const [username, setUsername] = useState('');
  const [roomName, setRoomName] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [joinRoomId, setJoinRoomId] = useState('');
  const [joinUsername, setJoinUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!username.trim()) { setError('Please enter a username'); return; }
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.post('/api/rooms', {
        roomName: roomName || undefined,
        language,
        username,
      });
      navigate(`/room/${data.roomId}?username=${encodeURIComponent(username)}`);
    } catch (err) {
      setError('Failed to create room. Is the server running?');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    if (!joinRoomId.trim()) { setError('Please enter a room ID'); return; }
    if (!joinUsername.trim()) { setError('Please enter a username'); return; }
    navigate(`/room/${joinRoomId.toUpperCase()}?username=${encodeURIComponent(joinUsername)}`);
  };

  return (
    <div className={styles.page}>
      <div className={styles.bg}>
        <div className={styles.grid} />
        <div className={styles.glow1} />
        <div className={styles.glow2} />
      </div>

      <div className={styles.container}>
        <div className={styles.hero}>
          <div className={styles.badge}>
            <span className={styles.dot} />
            Real-time Collaboration
          </div>
          <h1 className={styles.title}>
            Dev<span className={styles.accent}>Collab</span>
          </h1>
          <p className={styles.subtitle}>
            Code together, ship faster. Real-time collaborative editor with live cursors, chat, and multi-language support.
          </p>
        </div>

        <div className={styles.card}>
          <div className={styles.tabs}>
            <button
              className={`${styles.tab} ${tab === 'create' ? styles.activeTab : ''}`}
              onClick={() => { setTab('create'); setError(''); }}
            >
              Create Room
            </button>
            <button
              className={`${styles.tab} ${tab === 'join' ? styles.activeTab : ''}`}
              onClick={() => { setTab('join'); setError(''); }}
            >
              Join Room
            </button>
          </div>

          {error && <div className={styles.error}>{error}</div>}

          {tab === 'create' ? (
            <form className={styles.form} onSubmit={handleCreate}>
              <div className={styles.field}>
                <label>Your Username</label>
                <input
                  type="text"
                  placeholder="e.g. alice_dev"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={20}
                  autoFocus
                />
              </div>
              <div className={styles.field}>
                <label>Room Name <span className={styles.optional}>(optional)</span></label>
                <input
                  type="text"
                  placeholder="e.g. Sprint Planning"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  maxLength={40}
                />
              </div>
              <div className={styles.field}>
                <label>Language</label>
                <div className={styles.langGrid}>
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.value}
                      type="button"
                      className={`${styles.langBtn} ${language === lang.value ? styles.activeLang : ''}`}
                      onClick={() => setLanguage(lang.value)}
                    >
                      <span>{lang.icon}</span>
                      <span>{lang.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" className={styles.submit} disabled={loading}>
                {loading ? 'Creating...' : '⚡ Create Room'}
              </button>
            </form>
          ) : (
            <form className={styles.form} onSubmit={handleJoin}>
              <div className={styles.field}>
                <label>Room ID</label>
                <input
                  type="text"
                  placeholder="e.g. A1B2C3D4"
                  value={joinRoomId}
                  onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
                  maxLength={8}
                  style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.2em', fontSize: '1.2rem' }}
                  autoFocus
                />
              </div>
              <div className={styles.field}>
                <label>Your Username</label>
                <input
                  type="text"
                  placeholder="e.g. bob_eng"
                  value={joinUsername}
                  onChange={(e) => setJoinUsername(e.target.value)}
                  maxLength={20}
                />
              </div>
              <button type="submit" className={styles.submit}>
                🚀 Join Room
              </button>
            </form>
          )}
        </div>

        <div className={styles.features}>
          {[
            { icon: '⚡', title: 'Real-time Sync', desc: 'Changes sync instantly via WebSockets' },
            { icon: '👥', title: 'Live Cursors', desc: 'See teammates\' cursors in real-time' },
            { icon: '💬', title: 'Built-in Chat', desc: 'Discuss code without leaving the editor' },
            { icon: '🌐', title: '5 Languages', desc: 'JS, TS, Python, C++, Java' },
          ].map((f) => (
            <div key={f.title} className={styles.feature}>
              <span className={styles.featureIcon}>{f.icon}</span>
              <strong>{f.title}</strong>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
