import React from 'react';
import styles from './Sidebar.module.css';

export default function Sidebar({ users, currentUser }) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <span>Collaborators</span>
        <span className={styles.count}>{users.length}</span>
      </div>
      <div className={styles.list}>
        {users.map((user) => (
          <div
            key={user.socketId}
            className={`${styles.user} ${user.socketId === currentUser?.socketId ? styles.me : ''}`}
          >
            <div
              className={styles.avatar}
              style={{ background: user.color, boxShadow: `0 0 10px ${user.color}40` }}
            >
              {user.username[0].toUpperCase()}
            </div>
            <div className={styles.info}>
              <span className={styles.name}>
                {user.username}
                {user.socketId === currentUser?.socketId && (
                  <span className={styles.youBadge}>you</span>
                )}
              </span>
              <span className={styles.joinTime}>
                {formatTime(user.joinedAt)}
              </span>
            </div>
            <div className={styles.activeDot} style={{ background: user.color }} />
          </div>
        ))}
      </div>
    </aside>
  );
}

function formatTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
