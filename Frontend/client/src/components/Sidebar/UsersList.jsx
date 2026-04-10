export default function UsersList({ users, onStartPrivateChat, loading }) {
  if (loading) {
    return (
      <div className="users-list-wrap" aria-hidden="true">
        <div className="sidebar-title">Users</div>
        <div className="users-list">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={`user-skeleton-${idx}`} className="user-item user-item-skeleton">
              <div className="skeleton skeleton-avatar skeleton-avatar-sm" />
              <div className="user-meta">
                <div className="skeleton skeleton-line skeleton-line-main" />
                <div className="skeleton skeleton-line" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="users-list-wrap">
      <div className="sidebar-title">Users</div>
      <div className="users-list">
        {users.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => onStartPrivateChat(u.id)}
            className="user-item"
          >
            <div className="user-avatar-wrap">
              {u.profileImage ? (
                <img
                  src={u.profileImage}
                  alt=""
                  className="avatar avatar-sm"
                />
              ) : (
                <div className="avatar avatar-sm avatar-fallback">
                  {u.username?.slice(0, 1)?.toUpperCase() || '?'}
                </div>
              )}
              <span
                className={[
                  'status-dot',
                  u.isOnline ? 'is-online' : 'is-offline',
                ].join(' ')}
              />
            </div>
            <div className="user-meta">
              <div className="user-name">{u.username}</div>
              <div className="user-status">{u.isOnline ? 'online' : 'offline'}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

