import { Link, useParams } from 'react-router-dom'
import { useLoad } from '../hooks/useLoad'
import { getReveal } from '../services/drawService'
import { Avatar, Empty, Loader } from '../components/ui'
import { Snow } from '../components/Art'

export default function Reveal() {
  const { id } = useParams()
  const { data, error, loading } = useLoad(() => getReveal(id), [id])

  return (
    <div className="stack">
      <Link to={'/groups/' + id} className="small">← Back to group</Link>
      <div className="match">
        <Snow />
        <h1>The big reveal ✨</h1>
        <p style={{ color: '#cfe0d5' }}>Who was whose Secret Santa</p>
      </div>
      {loading && <Loader />}
      {error && (
        <div className="card">
          <Empty title="Not yet!" text={error.status === 404 ? 'Reveal is not available yet' : error.message} />
        </div>
      )}
      {data && (
        <div className="card">
          {data.map(p => (
            <div className="reveal-pair" key={p.santa}>
              <Avatar name={p.santa} size={34} />
              <span>{p.santa}</span>
              <span className="muted">🎁 →</span>
              <span>{p.recipient}</span>
              <Avatar name={p.recipient} size={34} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
