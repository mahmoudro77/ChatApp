import { useEffect, useMemo, useRef, useState } from 'react';

export default function ChatWindow({
  userId,
  room,
  messages,
  typingUser,
  onSendText,
  onSendAttachment,
  onTyping,
  onLoadOlder,
  hasMoreOlder,
  loadingOlder,
}) {
  const listRef = useRef(null);
  const endRef = useRef(null);
  const [atBottom, setAtBottom] = useState(true);

  const title = useMemo(() => {
    if (!room) return '';
    return room.roomType === 'private' ? room.otherUser?.username || 'Private Chat' : room.name;
  }, [room]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;

    const onScroll = () => {
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      setAtBottom(distance < 80);
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Auto-scroll when new messages arrive and user is already near bottom.
  useEffect(() => {
    if (!atBottom) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, atBottom]);

  // Infinite scroll: load older when reaching top.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;

    const onScroll = () => {
      if (!hasMoreOlder || loadingOlder) return;
      if (el.scrollTop <= 20) {
        const first = messages[0];
        const before = first?.createdAt ? new Date(first.createdAt).toISOString() : null;
        if (before) {
          const prevScrollHeight = el.scrollHeight;
          const prevScrollTop = el.scrollTop;
          onLoadOlder(before).then(() => {
            // Keep current viewport anchored after prepending older messages.
            const newScrollHeight = el.scrollHeight;
            const delta = newScrollHeight - prevScrollHeight;
            el.scrollTop = prevScrollTop + delta;
          });
        }
      }
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [hasMoreOlder, loadingOlder, messages, onLoadOlder]);

  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const [draft, setDraft] = useState('');

  function handleSend(e) {
    e.preventDefault();
    const value = (draft || '').trim();
    if (!value) return;
    onSendText(value);
    setDraft('');
    onTyping?.(false);
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="border-b px-4 py-3 flex items-center justify-between">
        <div className="min-w-0">
          <div className="font-semibold truncate">{title || 'Select a room'}</div>
          {typingUser?.username ? (
            <div className="text-xs text-gray-500">
              {typingUser.username} is typing...
            </div>
          ) : null}
        </div>
        {room?.roomType === 'private' ? (
          <div className="text-xs text-gray-500">
            {room.otherUser?.isOnline ? 'online' : 'offline'}
          </div>
        ) : null}
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-2 bg-gray-50">
        {!room ? <div className="text-center text-gray-500 mt-10">Pick a room on the left</div> : null}
        {messages.map((msg) => {
          const mine = msg.sender?.id === userId;
          return (
            <div key={msg.id} className={mine ? 'flex justify-end' : 'flex justify-start'}>
              <div
                className={[
                  'max-w-[70%] rounded-2xl px-3 py-2 break-words',
                  mine ? 'bg-purple-600 text-white' : 'bg-white border text-gray-900',
                ].join(' ')}
              >
                {msg.type === 'text' ? <div className="whitespace-pre-wrap">{msg.text}</div> : null}
                {msg.type === 'image' ? (
                  <img className="max-w-[260px] rounded-xl" src={msg.mediaUrl} alt="" />
                ) : null}
                {msg.type === 'file' ? (
                  <a className="underline break-all" href={msg.mediaUrl} target="_blank" rel="noreferrer">
                    {msg.mediaName || 'Download file'}
                  </a>
                ) : null}
                <div className={mine ? 'text-[11px] opacity-80 mt-1' : 'text-[11px] text-gray-500 mt-1'}>
                  {new Date(msg.createdAt).toLocaleTimeString()}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="border-t p-3 bg-white">
        <form onSubmit={handleSend} className="flex gap-2 items-center">
          <input
            name="message"
            className="flex-1 border rounded-full px-4 py-2"
            placeholder="Type a message..."
            value={draft}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              onTyping?.(true);
              if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
              typingTimeoutRef.current = setTimeout(() => onTyping?.(false), 1200);
            }}
          />

          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) await onSendAttachment(file);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
          />

          <button
            type="button"
            className="px-3 py-2 rounded-full bg-gray-100 hover:bg-gray-200"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload
          </button>

          <button type="submit" className="px-4 py-2 rounded-full bg-purple-600 text-white hover:bg-purple-700">
            Send
          </button>
        </form>
        {loadingOlder ? <div className="text-xs text-gray-500 mt-2">Loading more...</div> : null}
      </div>
    </div>
  );
}

