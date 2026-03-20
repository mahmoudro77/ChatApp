export default function UsersList({ users, onStartPrivateChat }) {
  return (
    <div className="space-y-2">
      <div className="px-3 text-xs uppercase tracking-wider text-gray-500">Users</div>
      <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
        {users.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => onStartPrivateChat(u.id)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-purple-50 text-left"
          >
            <div className="relative">
              {u.profileImage ? (
                <img
                  src={u.profileImage}
                  alt=""
                  className="w-9 h-9 rounded-full object-cover border"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gray-200 border flex items-center justify-center text-gray-700">
                  {u.username?.slice(0, 1)?.toUpperCase() || '?'}
                </div>
              )}
              <span
                className={[
                  'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2',
                  u.isOnline ? 'bg-green-500 border-white' : 'bg-gray-400 border-white',
                ].join(' ')}
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{u.username}</div>
              <div className="text-xs text-gray-500">{u.isOnline ? 'online' : 'offline'}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

