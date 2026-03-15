import React, { useState } from 'react';
import styles from './JoinModal.module.css';

export default function JoinModal({ roomId, onJoin, error }) {
  const [username, setUsername] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username.trim()) onJoin(username.trim());
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.icon}>🚀</div>
        <h2>Join Room</h2>
        <p>
          Joining room <strong className={styles.roomId}>{roomId}</strong>
        </p>
        {error && <div className={styles.error}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={20}
            autoFocus
            className={styles.input}
          />
          <button type="submit" className={styles.btn} disabled={!username.trim()}>
            Join Session →
          </button>
        </form>
      </div>
    </div>
  );
}
