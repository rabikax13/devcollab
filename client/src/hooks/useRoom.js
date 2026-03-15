import { useState, useEffect, useCallback } from 'react';

export function useRoom(socket, emit, on) {
  const [room, setRoom] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  const joinRoom = useCallback((roomId, username) => {
    emit('room:join', { roomId, username });
  }, [emit]);

  const leaveRoom = useCallback((roomId) => {
    emit('room:leave', { roomId });
  }, [emit]);

  const changeLanguage = useCallback((roomId, language) => {
    emit('room:change-language', { roomId, language });
  }, [emit]);

  useEffect(() => {
    const unsubJoined = on('room:joined', ({ room, currentUser }) => {
      setRoom(room);
      setCurrentUser(currentUser);
      setUsers(room.users);
      setIsConnected(true);
      setError(null);
    });

    const unsubError = on('room:error', ({ message }) => {
      setError(message);
    });

    const unsubUserJoined = on('room:user-joined', ({ user, users }) => {
      setUsers(users);
    });

    const unsubUserLeft = on('room:user-left', ({ user, users }) => {
      setUsers(users);
    });

    const unsubLangChanged = on('room:language-changed', ({ language }) => {
      setRoom((prev) => prev ? { ...prev, language } : prev);
    });

    return () => {
      unsubJoined?.();
      unsubError?.();
      unsubUserJoined?.();
      unsubUserLeft?.();
      unsubLangChanged?.();
    };
  }, [on]);

  return {
    room, setRoom,
    currentUser,
    users, setUsers,
    error, setError,
    isConnected,
    joinRoom, leaveRoom, changeLanguage,
  };
}
