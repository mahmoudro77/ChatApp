import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MdClose,
  MdDarkMode,
  MdLightMode,
  MdLogout,
  MdMenu,
} from "react-icons/md";
import RoomsList from "../components/Sidebar/RoomsList";
import UsersList from "../components/Sidebar/UsersList";
import ChatWindow from "../components/Chat/ChatWindow";

const API_BASE = "http://localhost:5000";

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || "Request failed");
  return data;
}

function mergeUniqueMessages(items) {
  const map = new Map();
  for (const msg of items) {
    if (!msg || !msg.id) continue;
    if (!map.has(msg.id)) {
      map.set(msg.id, msg);
      continue;
    }

    // Keep latest status fields while preserving first insertion order.
    map.set(msg.id, { ...map.get(msg.id), ...msg });
  }
  return Array.from(map.values());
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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState("light");
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const currentRoomRef = useRef(null);
  const roomLoadSeqRef = useRef(0);
  const loadingOlderRef = useRef(false);

  const typingUser = currentRoom ? typingUserByRoom[currentRoom.id] : null;

  const authHeaders = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
    }),
    [token],
  );

  async function refreshRooms() {
    if (!token) return;
    setLoadingRooms(true);
    try {
      const data = await fetchJson(`${API_BASE}/api/rooms`, {
        headers: authHeaders,
      });
      setRooms(data.rooms || []);
    } finally {
      setLoadingRooms(false);
    }
  }

  async function refreshUsers() {
    if (!token) return;
    setLoadingUsers(true);
    try {
      const data = await fetchJson(`${API_BASE}/api/users/users`, {
        headers: authHeaders,
      });
      setUsers(data.users || []);
    } finally {
      setLoadingUsers(false);
    }
  }

  async function loadLatestMessages(roomId, loadSeq) {
    setMessages([]);
    setHasMoreOlder(true);
    setLoadingMessages(true);
    try {
      const data = await fetchJson(
        `${API_BASE}/api/rooms/${roomId}/messages?limit=20`,
        {
          headers: authHeaders,
        },
      );

      if (roomLoadSeqRef.current !== loadSeq) return;
      if (currentRoomRef.current?.id !== roomId) return;

      setMessages(mergeUniqueMessages(data.messages || []));
      setHasMoreOlder(!!data.hasMore);
    } finally {
      setLoadingMessages(false);
    }
  }

  const loadOlder = useCallback(
    async (beforeISO) => {
      if (!currentRoomRef.current) return;
      const roomId = currentRoomRef.current.id;
      if (loadingOlderRef.current) return;
      const loadSeqAtStart = roomLoadSeqRef.current;
      loadingOlderRef.current = true;
      setLoadingOlder(true);
      try {
        const data = await fetchJson(
          `${API_BASE}/api/rooms/${roomId}/messages?limit=20&before=${encodeURIComponent(beforeISO)}`,
          { headers: authHeaders },
        );

        if (roomLoadSeqRef.current !== loadSeqAtStart) return;
        if (currentRoomRef.current?.id !== roomId) return;

        setMessages((prev) =>
          mergeUniqueMessages([...(data.messages || []), ...prev]),
        );
        setHasMoreOlder(!!data.hasMore);
      } finally {
        loadingOlderRef.current = false;
        setLoadingOlder(false);
      }
    },
    [authHeaders],
  );

  async function handleSelectRoom(room) {
    const nextLoadSeq = roomLoadSeqRef.current + 1;
    roomLoadSeqRef.current = nextLoadSeq;
    currentRoomRef.current = room;

    setCurrentRoom(room);
    setUnreadByRoom((prev) => {
      if (!room?.id) return prev;
      return { ...prev, [room.id]: 0 };
    });

    // Join public rooms via socket.
    if (socket && room?.roomType === "public")
      socket.emit("joinRoom", { roomId: room.id });

    await loadLatestMessages(room.id, nextLoadSeq);
    if (socket) socket.emit("markRead", { roomId: room.id });

    if (window.matchMedia && window.matchMedia("(max-width: 900px)").matches) {
      setSidebarOpen(false);
    }
  }

  async function handleSendText(text) {
    if (!socket || !currentRoom) return;
    const clientMessageId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    socket.emit("sendMessage", {
      roomId: currentRoom.id,
      type: "text",
      text,
      clientMessageId,
    });
  }

  async function handleSendAttachment(file) {
    if (!socket || !currentRoom) return;

    const form = new FormData();
    form.append("file", file);
    const data = await fetchJson(`${API_BASE}/api/uploads`, {
      method: "POST",
      headers: authHeaders,
      body: form,
    });

    const mime = file.type || "";
    const type = mime.startsWith("image/") ? "image" : "file";
    const clientMessageId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    socket.emit("sendMessage", {
      roomId: currentRoom.id,
      type,
      mediaUrl: `${API_BASE}${data.file.url}`,
      mediaName: file.name || data.file.filename,
      clientMessageId,
    });
  }

  function handleTyping(isTyping) {
    if (!socket || !currentRoom) return;
    socket.emit("typing", { roomId: currentRoom.id, isTyping: !!isTyping });
  }

  async function handleStartPrivateChat(otherUserId) {
    if (!socket || !token) return;
    try {
      const data = await fetchJson(
        `${API_BASE}/api/rooms/private/${otherUserId}`,
        {
          headers: authHeaders,
        },
      );
      const room = data.room;
      if (!room) return;

      setRooms((prev) => {
        const exists = prev.some((r) => r.id === room.id);
        if (exists) return prev;
        return [
          { id: room.id, roomType: "private", otherUser: room.otherUser },
          ...prev,
        ];
      });

      // Private rooms are auto-joined on connect, but joining is safe.
      socket.emit("joinRoom", { roomId: room.id });
      await handleSelectRoom({
        id: room.id,
        roomType: "private",
        otherUser: room.otherUser,
      });
    } catch {
      // Keep UI responsive if room creation request fails.
    }
  }

  function playNotification() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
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
    currentRoomRef.current = currentRoom;
  }, [currentRoom]);

  useEffect(() => {
    loadingOlderRef.current = loadingOlder;
  }, [loadingOlder]);

  useEffect(() => {
    refreshRooms().catch(() => {});
    refreshUsers().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    const stored = localStorage.getItem("chat_theme");
    if (stored === "light" || stored === "dark") {
      setTheme(stored);
      return;
    }

    const isDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(isDark ? "dark" : "light");
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("chat_theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const onKeyDown = (e) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    if (!socket) return;

    const onPresence = (payload) => {
      // Keep users list updated for UI.
      setUsers((prev) =>
        prev.map((u) =>
          u.id === payload.userId
            ? {
                ...u,
                isOnline: payload.isOnline,
                lastSeen: payload.lastSeen || u.lastSeen,
                profileImage: payload.profileImage || u.profileImage,
              }
            : u,
        ),
      );

      setRooms((prev) =>
        prev.map((r) => {
          if (r.roomType !== "private") return r;
          if (r.otherUser?.id !== payload.userId) return r;
          return {
            ...r,
            otherUser: {
              ...r.otherUser,
              isOnline: payload.isOnline,
              lastSeen: payload.lastSeen || r.otherUser?.lastSeen,
            },
          };
        }),
      );
    };

    const onTyping = (payload) => {
      const { roomId, userId: whoId, username, isTyping } = payload || {};
      if (!roomId) return;
      if (whoId === userId) return;
      if (isTyping) {
        setTypingUserByRoom((prev) => ({
          ...prev,
          [roomId]: { userId: whoId, username },
        }));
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
      const activeRoomId = currentRoomRef.current?.id;

      setMessages((prev) => {
        if (activeRoomId !== roomId) return prev;
        return mergeUniqueMessages([...prev, msg]);
      });

      setUnreadByRoom((prev) => {
        if (activeRoomId === roomId) return { ...prev, [roomId]: 0 };
        const next = (prev[roomId] || 0) + 1;
        return { ...prev, [roomId]: next };
      });

      if (activeRoomId !== roomId) {
        playNotification();
      }

      if (msg.sender?.id !== userId && socket) {
        if (activeRoomId === roomId) {
          socket.emit("markRead", { roomId, messageId: msg.id });
        } else {
          socket.emit("markDelivered", { roomId, messageId: msg.id });
        }
      }
    };

    const onMessageStatusUpdated = (payload) => {
      if (!payload?.messageId) return;
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== payload.messageId) return m;
          return {
            ...m,
            deliveredAt: payload.deliveredAt || m.deliveredAt || null,
            readAt: payload.readAt || m.readAt || null,
            status: payload.status || m.status || "sent",
          };
        }),
      );
    };

    const onMessageError = (payload) => {
      // Keep this visible while stabilizing the message pipeline.
      // eslint-disable-next-line no-console
      console.warn(
        "messageError",
        payload?.reason || "unknown_error",
        payload || {},
      );
    };

    socket.on("presenceUpdate", onPresence);
    socket.on("typing", onTyping);
    socket.on("receiveMessage", onReceive);
    socket.on("messageStatusUpdated", onMessageStatusUpdated);
    socket.on("messageError", onMessageError);

    return () => {
      socket.off("presenceUpdate", onPresence);
      socket.off("typing", onTyping);
      socket.off("receiveMessage", onReceive);
      socket.off("messageStatusUpdated", onMessageStatusUpdated);
      socket.off("messageError", onMessageError);
    };
  }, [socket, userId]);

  useEffect(() => {
    if (!socket || !rooms.length) return;
    // Pick first available room if none selected.
    if (!currentRoom) {
      handleSelectRoom(rooms[0]).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, rooms]);

  return (
    <div
      className={["chat-layout", sidebarOpen ? "sidebar-open" : ""].join(" ")}
    >
      <button
        type="button"
        className="sidebar-overlay"
        aria-label="Close sidebar"
        onClick={() => setSidebarOpen(false)}
      />

      <aside
        className="chat-sidebar"
        aria-hidden={
          !sidebarOpen &&
          typeof window !== "undefined" &&
          window.matchMedia &&
          window.matchMedia("(max-width: 900px)").matches
        }
      >
        <div className="sidebar-header">
          <div className="sidebar-user">
            {user.profileImage ? (
              <img
                src={user.profileImage}
                alt=""
                className="avatar avatar-me"
              />
            ) : (
              <div className="avatar avatar-fallback avatar-me">
                {user.username?.slice(0, 1)?.toUpperCase()}
              </div>
            )}
            <div className="sidebar-user-meta">
              <div className="sidebar-username">{user.username}</div>
              <div className="sidebar-status">
                {user.isOnline ? "online" : "offline"}
              </div>
            </div>
          </div>
          <div className="sidebar-actions">
            <button
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              type="button"
              className="theme-button"
              title={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              aria-label={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
            >
              {theme === "dark" ? (
                <MdLightMode className="btn-icon" aria-hidden="true" />
              ) : (
                <MdDarkMode className="btn-icon" aria-hidden="true" />
              )}
            </button>
            <button
              onClick={() => setSidebarOpen(false)}
              type="button"
              className="sidebar-close"
              title="Close sidebar"
              aria-label="Close sidebar"
            >
              <MdClose className="btn-icon" aria-hidden="true" />
            </button>
            <button
              onClick={logout}
              type="button"
              className="logout-button"
              title="Logout"
              aria-label="Logout"
            >
              <MdLogout className="btn-icon" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>

        <div className="sidebar-section sidebar-rooms">
          <div className="sidebar-title">Chat rooms</div>
          <RoomsList
            rooms={rooms}
            currentRoomId={currentRoom?.id || ""}
            onSelectRoom={handleSelectRoom}
            unreadByRoom={unreadByRoom}
            loading={loadingRooms}
          />
        </div>

        <div className="sidebar-section sidebar-users">
          <UsersList
            users={users}
            onStartPrivateChat={handleStartPrivateChat}
            loading={loadingUsers}
          />
        </div>
      </aside>

      <main className="chat-main">
        <button
          type="button"
          className="mobile-sidebar-toggle"
          onClick={() => setSidebarOpen((v) => !v)}
          title={sidebarOpen ? "Hide chats" : "Show chats"}
          aria-label={sidebarOpen ? "Hide chats" : "Show chats"}
        >
          {sidebarOpen ? (
            <MdClose className="btn-icon" aria-hidden="true" />
          ) : (
            <MdMenu className="btn-icon" aria-hidden="true" />
          )}
        </button>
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
          loadingMessages={loadingMessages}
        />
      </main>
    </div>
  );
}
