import { Link } from 'react-router-dom'
import { Tree } from '../components/Art'

export default function NotFound() {
  return (
    <div className="not-found">
      <Tree size={100} />
      <h1>Page not found</h1>
      <p className="muted">This gift seems to be lost.</p>
      <Link className="btn" to="/">Go home</Link>
    </div>
  )
}
