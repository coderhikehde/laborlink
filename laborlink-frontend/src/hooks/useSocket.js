import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

export default function useSocket(siteId) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      if (siteId) socket.emit('join-site', siteId);
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('attendance:update', (data) => setLastEvent({ type: 'attendance', ...data }));
    socket.on('attendance:verified', (data) => setLastEvent({ type: 'verified', ...data }));
    socket.on('dispute:updated', (data) => setLastEvent({ type: 'dispute', ...data }));
    socket.on('payment:confirmed', (data) => setLastEvent({ type: 'payment', ...data }));
    socket.on('sos:alert', (data) => setLastEvent({ type: 'sos', ...data }));

    return () => socket.disconnect();
  }, [siteId]);

  const emit = useCallback((event, data) => {
    socketRef.current?.emit(event, data);
  }, []);

  const on = useCallback((event, handler) => {
    socketRef.current?.on(event, handler);
    return () => socketRef.current?.off(event, handler);
  }, []);

  return { connected, lastEvent, emit, on, socket: socketRef };
}
