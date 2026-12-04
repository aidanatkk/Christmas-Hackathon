import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { GiftPile, Logo, Snow } from '../components/Art'

const steps = [
  ['Create a group', 'Set the budget and dates, then share the invite link with friends or colleagues.'],
  ['Add your wishlist', 'Everyone writes what they would like to get, so nobody has to guess.'],
  ['Draw and gift', 'The organizer starts the draw. You see only your person and can chat anonymously.']
]

export default function Landing() {
  const { user } = useAuth()

  return (
    <div className="landing">
      <Snow />
      <nav className="landing-nav">
        <Logo />
        {user ? (
          <Link className="btn btn-small" to="/dashboard">Open dashboard</Link>
        ) : (
          <div className="row">
            <Link className="btn btn-small btn-ghost" to="/login">Log In</Link>
            <Link className="btn btn-small" to="/register">Sign Up</Link>
          </div>
        )}
      </nav>

      <section className="hero">
        <div>
          <h1>Secret Santa <em>made easy</em></h1>
          <p>Organize a gift exchange with friends, family or your team. Fair draw, wishlists and an anonymous chat in one place.</p>
          <div className="row wrap" style={{ marginTop: 24 }}>
            <Link className="btn" to={user ? '/groups/new' : '/register'}>🎁 Create a Group</Link>
            <Link className="btn btn-ghost" to={user ? '/join' : '/login'}>Join with a code</Link>
          </div>
        </div>
        <GiftPile />
      </section>

      <section className="steps">
        <h2>How it works</h2>
        <div className="grid grid-3">
          {steps.map(([title, text], i) => (
            <div className="step" key={title}>
              <span className="step-num">{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
