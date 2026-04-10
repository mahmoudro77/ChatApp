export default function RoomsList({ rooms, currentRoomId, onSelectRoom, unreadByRoom, loading }) {
  if (loading) {
    return (
      <div className="rooms-list" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={`room-skeleton-${idx}`} className="room-item room-item-skeleton">
            <div className="skeleton skeleton-avatar" />
            <div className="room-meta">
              <div className="skeleton skeleton-line skeleton-line-main" />
              <div className="skeleton skeleton-line" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="rooms-list">
      {rooms.map((room) => {
        const isActive = room.id === currentRoomId;
        const unread = unreadByRoom?.[room.id] || 0;

        const title =
          room.roomType === 'private' ? room.otherUser?.username || 'Private Chat' : room.name;
        const subtitle = room.roomType === 'private' ? 'Private' : 'Public Room';
        const avatar =
          room.roomType === 'private' ? room.otherUser?.profileImage || '' : '';

        return (
          <button
            key={room.id}
            onClick={() => onSelectRoom(room)}
            className={[ 'room-item', isActive ? 'is-active' : '' ].join(' ')}
            type="button"
          >
            <div className="room-avatar-wrap">
              {avatar ? (
                <img
                  src={avatar}
                  alt=""
                  className="avatar"
                />
              ) : (
                <div className="avatar avatar-fallback">
                  {title?.slice(0, 1)?.toUpperCase() || '?'}
                </div>
              )}
              {unread > 0 ? (
                <div className={[ 'room-unread', isActive ? 'is-active' : '' ].join(' ')}>
                  {unread > 99 ? '99+' : unread}
                </div>
              ) : null}
            </div>

            <div className="room-meta">
              <div className="room-title">{title}</div>
              <div className={[ 'room-subtitle', isActive ? 'is-active' : '' ].join(' ')}>
                {subtitle}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

