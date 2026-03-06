import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 5;

export const getSocket = () => {
  if (!socket) {
    // กำหนด URL ให้ถูกต้อง
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 
      (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');

    console.log('🔌 Connecting to socket server at:', socketUrl);

    socket = io(socketUrl, {
      path: '/api/socket',
      transports: ['polling'], 
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
      autoConnect: true,
      forceNew: true,
    });

    // Connection events
    socket.on('connect', () => {
      console.log('✅ Socket connected successfully with ID:', socket?.id);
      reconnectAttempts = 0; // reset attempts when connected
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error.message);
      reconnectAttempts++;

      // ถ้าเชื่อมต่อด้วย polling ไม่ได้ ให้ลองใช้ websocket
      if (socket && socket.io.opts.transports) {
        if (reconnectAttempts > 3) {
          console.log('Switching to websocket only...');
          socket.io.opts.transports = ['websocket'];
        }
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('📴 Socket disconnected:', reason);
      if (reason === 'io server disconnect') {
        // Server ตัดการเชื่อมต่อ, ให้ reconnect
        socket?.connect();
      }
    });

    socket.on('reconnect', (attemptNumber) => {
      console.log('🔄 Socket reconnected after', attemptNumber, 'attempts');
    });

    socket.on('reconnect_attempt', (attemptNumber) => {
      console.log('🔄 Reconnection attempt #', attemptNumber);
    });

    socket.on('reconnect_error', (error) => {
      console.error('❌ Reconnection error:', error);
    });

    socket.on('reconnect_failed', () => {
      console.error('❌ Reconnection failed after all attempts');
    });

    socket.on('error', (error) => {
      console.error('❌ Socket error:', error);
    });

    // Custom events
    socket.on('connected', (data) => {
      console.log('📨 Server says:', data);
    });
  }

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    console.log('🔌 Disconnecting socket...');
    socket.disconnect();
    socket = null;
    reconnectAttempts = 0;
  }
};

// ฟังก์ชันตรวจสอบสถานะ
export const getSocketStatus = () => {
  if (!socket) return 'disconnected';
  if (socket.connected) return 'connected';
  if (socket.disconnected) return 'disconnected';
  return 'connecting';
};