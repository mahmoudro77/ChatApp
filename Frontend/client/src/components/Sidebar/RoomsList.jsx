export default function RoomsList({ rooms, currentRoomId, onSelectRoom, unreadByRoom }) {
  return (
    <div className="space-y-1">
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
            className={[
              'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition',
              isActive ? 'bg-purple-600 text-white' : 'hover:bg-purple-50',
            ].join(' ')}
            type="button"
          >
            <div className="relative">
              {avatar ? (
                <img
                  src={avatar}
                  alt=""
                  className="w-10 h-10 rounded-full object-cover border"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gray-200 border flex items-center justify-center text-gray-700">
                  {title?.slice(0, 1)?.toUpperCase() || '?'}
                </div>
              )}
              {unread > 0 ? (
                <div className={['absolute -top-1 -right-1 text-xs rounded-full px-2 py-0.5', isActive ? 'bg-white text-purple-700' : 'bg-purple-600 text-white'].join(' ')}>
                  {unread > 99 ? '99+' : unread}
                </div>
              ) : null}
            </div>

            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{title}</div>
              <div className={['text-xs opacity-80 truncate', isActive ? 'text-white' : 'text-gray-500'].join(' ')}>
                {subtitle}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

