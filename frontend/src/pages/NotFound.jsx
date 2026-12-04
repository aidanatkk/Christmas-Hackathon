import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="not-found">
      <img src="/img/thumb-tree.png" alt="" style={{ width: 140, borderRadius: 24 }} />
      <h1>Page not found</h1>
      <p className="muted">This gift seems to be lost under the tree.</p>
      <Link className="btn" to="/">Go home</Link>
    </div>
  )
}
