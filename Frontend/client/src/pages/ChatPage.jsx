import { useEffect, useMemo, useState } from 'react';
import RoomsList from '../components/Sidebar/RoomsList';
import UsersList from '../components/Sidebar/UsersList';
import ChatWindow from '../components/Chat/ChatWindow';

const API_BASE = 'http://localhost:5000';

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || 'Request failed');
  return data;
}

export default function ChatPage({ user, token, socket, logout }) {
  const userId = user?.id;

  const [rooms, setRooms] = useState([]);
  const [users, setUsers] = useState([]);

  const [currentRoom, setCurrentRoom] = useState(null);
  const [messages, setMessages] = useState([]);

  const [unreadByRoom, setUnreadByRoom] = useState({});
  const [typingUserByRoom, setTypingUserByRoom] = useState({});
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreOlder, setHasMoreOlder] = useState(true);

  const typingUser = currentRoom ? typingUserByRoom[currentRoom.id] : null;

  const authHeaders = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  async function refreshRooms() {
    if (!token) return;
    const data = await fetchJson(`${API_BASE}/api/rooms`, { headers: authHeaders });
    setRooms(data.rooms || []);
  }

  async function refreshUsers() {
    if (!token) return;
    const data = await fetchJson(`${API_BASE}/api/users`, { headers: authHeaders });
    setUsers(data.users || []);
  }

  async function loadLatestMessages(roomId) {
    setMessages([]);
    setHasMoreOlder(true);
    const data = await fetchJson(`${API_BASE}/api/rooms/${roomId}/messages?limit=20`, {
      headers: authHeaders,
    });
    setMessages(data.messages || []);
    setHasMoreOlder(!!data.hasMore);
  }

  async function loadOlder(beforeISO) {
    if (!currentRoom) return;
    const roomId = currentRoom.id;
    if (loadingOlder) return;
    setLoadingOlder(true);
    try {
      const data = await fetchJson(
        `${API_BASE}/api/rooms/${roomId}/messages?limit=20&before=${encodeURIComponent(beforeISO)}`,
        { headers: authHeaders }
      );
      setMessages((prev) => [...(data.messages || []), ...prev]);
      setHasMoreOlder(!!data.hasMore);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function handleSelectRoom(room) {
    setCurrentRoom(room);
    setUnreadByRoom((prev) => {
      if (!room?.id) return prev;
      return { ...prev, [room.id]: 0 };
    });

    // Join public rooms via socket.
    if (socket && room?.roomType === 'public') socket.emit('joinRoom', { roomId: room.id });

    await loadLatestMessages(room.id);
  }

  async function handleSendText(text) {
    if (!socket || !currentRoom) return;
    socket.emit('sendMessage', {
      roomId: currentRoom.id,
      type: 'text',
      text,
    });
  }

  async function handleSendAttachment(file) {
    if (!socket || !currentRoom) return;

    const form = new FormData();
    form.append('file', file);
    const data = await fetchJson(`${API_BASE}/api/uploads`, {
      method: 'POST',
      headers: authHeaders,
      body: form,
    });

    const mime = file.type || '';
    const type = mime.startsWith('image/') ? 'image' : 'file';
    socket.emit('sendMessage', {
      roomId: currentRoom.id,
      type,
      mediaUrl: `${API_BASE}${data.file.url}`,
      mediaName: file.name || data.file.filename,
    });
  }

  function handleTyping(isTyping) {
    if (!socket || !currentRoom) return;
    socket.emit('typing', { roomId: currentRoom.id, isTyping: !!isTyping });
  }

  async function handleStartPrivateChat(otherUserId) {
    if (!socket || !token) return;
    const data = await fetchJson(`${API_BASE}/api/rooms/private/${otherUserId}`, {
      headers: authHeaders,
    });
    const room = data.room;
    if (!room) return;

    setRooms((prev) => {
      const exists = prev.some((r) => r.id === room.id);
      if (exists) return prev;
      return [
        { id: room.id, roomType: 'private', otherUser: room.otherUser },
        ...prev,
      ];
    });

    // Private rooms are auto-joined on connect, but joining is safe.
    socket.emit('joinRoom', { roomId: room.id });
    await handleSelectRoom({ id: room.id, roomType: 'private', otherUser: room.otherUser });
  }

  function playNotification() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, 120);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    refreshRooms().catch(() => {});
    refreshUsers().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!socket) return;

    const onPresence = (payload) => {
      // Keep users list updated for UI.
      setUsers((prev) =>
        prev.map((u) =>
          u.id === payload.userId
            ? { ...u, isOnline: payload.isOnline, profileImage: payload.profileImage || u.profileImage }
            : u
        )
      );

      setRooms((prev) =>
        prev.map((r) => {
          if (r.roomType !== 'private') return r;
          if (r.otherUser?.id !== payload.userId) return r;
          return { ...r, otherUser: { ...r.otherUser, isOnline: payload.isOnline } };
        })
      );
    };

    const onTyping = (payload) => {
      const { roomId, userId: whoId, username, isTyping } = payload || {};
      if (!roomId) return;
      if (whoId === userId) return;
      if (isTyping) {
        setTypingUserByRoom((prev) => ({ ...prev, [roomId]: { userId: whoId, username } }));
      } else {
        setTypingUserByRoom((prev) => {
          const next = { ...prev };
          delete next[roomId];
          return next;
        });
      }
    };

    const onReceive = (msg) => {
      const roomId = msg.roomId;
      setMessages((prev) => {
        if (currentRoom?.id !== roomId) return prev;
        // Avoid duplicates by id
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });

      setUnreadByRoom((prev) => {
        if (currentRoom?.id === roomId) return { ...prev, [roomId]: 0 };
        const next = (prev[roomId] || 0) + 1;
        return { ...prev, [roomId]: next };
      });

      if (currentRoom?.id !== roomId) {
        playNotification();
      }
    };

    socket.on('presenceUpdate', onPresence);
    socket.on('typing', onTyping);
    socket.on('receiveMessage', onReceive);

    return () => {
      socket.off('presenceUpdate', onPresence);
      socket.off('typing', onTyping);
      socket.off('receiveMessage', onReceive);
    };
  }, [socket, currentRoom, userId]);

  useEffect(() => {
    if (!socket || !rooms.length) return;
    // Pick first available room if none selected.
    if (!currentRoom) {
      handleSelectRoom(rooms[0]).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, rooms]);

  return (
    <div className="h-screen flex bg-white">
      <aside className="w-[340px] border-r bg-gray-50 flex flex-col">
        <div className="px-4 py-3 flex items-center justify-between border-b bg-white">
          <div className="flex items-center gap-3 min-w-0">
            {user.profileImage ? (
              <img src={user.profileImage} alt="" className="w-10 h-10 rounded-full object-cover border" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gray-200 border flex items-center justify-center text-gray-700 font-semibold">
                {user.username?.slice(0, 1)?.toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-semibold truncate">{user.username}</div>
              <div className="text-xs text-gray-500">{user.isOnline ? 'online' : 'offline'}</div>
            </div>
          </div>
          <button onClick={logout} type="button" className="text-sm text-red-600 hover:underline">
            Logout
          </button>
        </div>

        <div className="p-3 border-b">
          <div className="text-xs uppercase tracking-wider text-gray-500 mb-2">Chat rooms</div>
          <RoomsList
            rooms={rooms}
            currentRoomId={currentRoom?.id || ''}
            onSelectRoom={handleSelectRoom}
            unreadByRoom={unreadByRoom}
          />
        </div>

        <div className="p-3 overflow-y-auto">
          <UsersList users={users} onStartPrivateChat={handleStartPrivateChat} />
        </div>
      </aside>

      <main className="flex-1 h-full">
        <ChatWindow
          userId={userId}
          room={currentRoom}
          messages={messages}
          typingUser={typingUser}
          onSendText={handleSendText}
          onSendAttachment={handleSendAttachment}
          onTyping={handleTyping}
          onLoadOlder={loadOlder}
          hasMoreOlder={hasMoreOlder}
          loadingOlder={loadingOlder}
        />
      </main>
    </div>
  );
}

