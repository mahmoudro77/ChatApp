import { useEffect, useMemo, useRef, useState } from 'react';
import { MdAttachFile, MdDone, MdDoneAll, MdSend } from 'react-icons/md';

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
  loadingMessages,
}) {
  const listRef = useRef(null);
  const endRef = useRef(null);
  const [atBottom, setAtBottom] = useState(true);

  const title = useMemo(() => {
    if (!room) return '';
    return room.roomType === 'private' ? room.otherUser?.username || 'Private Chat' : room.name;
  }, [room]);

  const privatePresence = useMemo(() => {
    if (!room || room.roomType !== 'private') return '';
    if (room.otherUser?.isOnline) return 'online';
    if (!room.otherUser?.lastSeen) return 'offline';
    return `last seen ${new Date(room.otherUser.lastSeen).toLocaleString()}`;
  }, [room]);

  function getMessageStatus(msg) {
    if (msg.readAt || msg.status === 'read') {
      return { label: 'Seen', Icon: MdDoneAll, className: 'is-read' };
    }
    if (msg.deliveredAt || msg.status === 'delivered') {
      return { label: 'Delivered', Icon: MdDoneAll, className: 'is-delivered' };
    }
    return { label: 'Sent', Icon: MdDone, className: 'is-sent' };
  }

  function getSenderName(msg) {
    return msg?.sender?.username || 'Unknown user';
  }

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const ids = new Set();
    const dupes = [];
    for (const msg of messages) {
      if (!msg?.id) continue;
      if (ids.has(msg.id)) dupes.push(msg.id);
      ids.add(msg.id);
    }
    if (dupes.length) {
      // eslint-disable-next-line no-console
      console.warn('Duplicate message IDs detected:', dupes);
    }
  }, [messages]);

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
    <div className="chat-window">
      <div className="chat-header">
        <div className="chat-header-main">
          <div className="chat-title">{title || 'Select a room'}</div>
          {typingUser?.username ? (
            <div className="chat-typing">
              {typingUser.username} is typing...
            </div>
          ) : null}
        </div>
        {room?.roomType === 'private' ? (
          <div className="chat-presence">
            {privatePresence}
          </div>
        ) : null}
      </div>

      <div ref={listRef} className="messages-list">
        {!room ? <div className="chat-empty">Pick a room on the left</div> : null}
        {room && loadingMessages ? (
          <div className="messages-skeleton" aria-hidden="true">
            <div className="message-row">
              <div className="message-bubble-skeleton">
                <div className="skeleton skeleton-line skeleton-line-main" />
                <div className="skeleton skeleton-line" />
              </div>
            </div>
            <div className="message-row mine">
              <div className="message-bubble-skeleton mine">
                <div className="skeleton skeleton-line skeleton-line-main" />
                <div className="skeleton skeleton-line" />
              </div>
            </div>
            <div className="message-row">
              <div className="message-bubble-skeleton">
                <div className="skeleton skeleton-line skeleton-line-main" />
                <div className="skeleton skeleton-line" />
              </div>
            </div>
          </div>
        ) : null}
        {!loadingMessages && messages.map((msg) => {
          const mine = msg.sender?.id === userId;
          const status = getMessageStatus(msg);
          const senderName = getSenderName(msg);
          return (
            <div key={msg.id} className={mine ? 'message-row mine' : 'message-row'}>
              <div
                className={[
                  'message-bubble',
                  mine ? 'mine' : 'theirs',
                ].join(' ')}
              >
                {!mine ? <div className="message-sender">{senderName}</div> : null}
                {msg.type === 'text' ? <div className="message-text">{msg.text}</div> : null}
                {msg.type === 'image' ? (
                  <img className="message-image" src={msg.mediaUrl} alt="" />
                ) : null}
                {msg.type === 'file' ? (
                  <a className="message-file" href={msg.mediaUrl} target="_blank" rel="noreferrer">
                    {msg.mediaName || 'Download file'}
                  </a>
                ) : null}
                <div className={[ 'message-meta', mine ? 'mine' : '' ].join(' ')}>
                  {new Date(msg.createdAt).toLocaleTimeString()}
                  {mine ? (
                    <>
                      {' • '}
                      <span className={[ 'message-status', status.className ].join(' ')} title={status.label}>
                        <status.Icon className="status-icon" aria-hidden="true" />
                        <span className="sr-only">{status.label}</span>
                      </span>
                    </>
                  ) : ''}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="chat-composer-wrap">
        <form onSubmit={handleSend} className="chat-composer">
          <input
            name="message"
            className="chat-input"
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
            className="icon-button"
            onClick={() => fileInputRef.current?.click()}
            title="Upload file"
            aria-label="Upload file"
          >
            <MdAttachFile className="btn-icon" aria-hidden="true" />
            <span>Upload</span>
          </button>

          <button type="submit" className="send-button" title="Send message" aria-label="Send message">
            <MdSend className="btn-icon" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
        {loadingOlder ? <div className="loading-older">Loading more...</div> : null}
      </div>
    </div>
  );
}

