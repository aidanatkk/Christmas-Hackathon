import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLoad } from '../hooks/useLoad'
import { listGroups } from '../services/groupService'
import { Tree } from '../components/Art'
import { Empty, ErrorBox, Loader, StatusBadge } from '../components/ui'
import { day, daysLeft, money } from '../lib/format'

export default function Dashboard({ onlyGroups }) {
  const { user } = useAuth()
  const { data: groups, error, loading, reload } = useLoad(listGroups, [])

  return (
    <div>
      {onlyGroups ? (
        <div className="page-head">
          <div>
            <h1>My Groups</h1>
            <p className="muted">All exchanges you take part in</p>
          </div>
          <Link className="btn" to="/groups/new">➕ New group</Link>
        </div>
      ) : (
        <div className="welcome">
          <div>
            <h1>Welcome back, {user.name}!</h1>
            <p className="muted">Here are your Secret Santa groups.</p>
            <div className="row wrap" style={{ marginTop: 16 }}>
              <Link className="btn" to="/groups/new">➕ Create Group</Link>
              <Link className="btn btn-ghost" to="/join">🎟️ Join Group</Link>
            </div>
          </div>
          <Tree size={110} />
        </div>
      )}

      {loading && <Loader />}
      <ErrorBox error={error} onRetry={reload} />

      {groups && groups.length === 0 && (
        <div className="card">
          <Empty title="No groups yet" text="Create your first group or join one with an invite code.">
            <div className="row" style={{ justifyContent: 'center' }}>
              <Link className="btn" to="/groups/new">Create Group</Link>
              <Link className="btn btn-ghost" to="/join">Join Group</Link>
            </div>
          </Empty>
        </div>
      )}

      {groups && groups.length > 0 && (
        <>
          {!onlyGroups && <h2 style={{ marginBottom: 14 }}>Your groups</h2>}
          <div className="grid grid-2">
            {groups.map(g => (
              <Link key={g.id} to={'/groups/' + g.id} className="card group-card">
                <div className="top">
                  <div>
                    <h3>{g.name}</h3>
                    {g.my_role === 'organizer' && <span className="badge badge-organizer">Organizer</span>}
                  </div>
                  <StatusBadge status={g.status} />
                </div>
                {g.description && <p className="muted small">{g.description}</p>}
                <div className="facts">
                  <span>👥 <b>{g.member_count}</b> members</span>
                  <span>💰 <b>{money(g.budget, g.currency)}</b></span>
                  <span>📅 <b>{day(g.exchange_date)}</b></span>
                  {g.status === 'pending' && daysLeft(g.draw_date) > 0 && (
                    <span>🎲 draw in <b>{daysLeft(g.draw_date)}</b> days</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
