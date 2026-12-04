import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Logo, Snow, Snowflake, Sparkle, Sparkles, Wave } from '../components/Art'
import { ArrowRight, GiftIcon, UsersIcon, WandIcon } from '../components/Icons'

const features = [
  ['🎲', 'Fair draw', 'Nobody gets themselves, and couples can be kept apart with exclusions.'],
  ['📝', 'Wishlists', 'Everyone shares what they would love to get, so nobody has to guess.'],
  ['🤫', 'Anonymous chat', 'Ask your person anything while staying a secret until the reveal.']
]

export default function Landing() {
  const { user } = useAuth()

  return (
    <div className="landing">
      <section className="hero">
        <Snow />
        <Snowflake size={34} color="rgba(253,243,232,0.8)" style={{ position: 'absolute', left: '60%', top: '22%' }} />
        <Snowflake size={30} color="rgba(253,243,232,0.8)" style={{ position: 'absolute', right: '5%', top: '44%' }} />
        <Snowflake size={24} color="rgba(253,243,232,0.7)" style={{ position: 'absolute', left: '56%', top: '52%' }} />
        <Sparkle size={14} color="#fdf3e8" style={{ position: 'absolute', left: '39%', top: '13%' }} />
        <Sparkle size={10} color="#fdf3e8" style={{ position: 'absolute', left: '53%', top: '40%' }} />

        <div className="landing-nav">
          <Logo light />
          <nav>
            <a href="#about">About</a>
            <a href="#how">How it works</a>
            {user ? (
              <Link className="btn btn-light btn-small" to="/dashboard">Dashboard</Link>
            ) : (
              <Link className="btn btn-light btn-small" to="/login">Sign In</Link>
            )}
          </nav>
        </div>

        <div className="hero-inner">
          <div>
            <h1>
              Secret Santa,<br />
              <em>made easy</em> <Sparkles size={34} />
            </h1>
            <p>Create a group, exchange gifts, and spread the holiday magic together.</p>
            <div className="hero-buttons">
              <Link className="btn" to={user ? '/groups/new' : '/register'}>Create a Group</Link>
              <Link className="btn btn-ghost-light" to={user ? '/join' : '/login'}>Join a Group</Link>
            </div>
          </div>
        </div>

        <img className="hero-art" src="/img/hero-tree.png" alt="Christmas tree with gifts" />
        <Wave />
      </section>

      <section className="how" id="how">
        <h3>How it works?</h3>
        <div className="how-steps">
          <div className="how-step">
            <UsersIcon size={30} />
            <p>Create or join<br />a group</p>
          </div>
          <ArrowRight className="how-arrow" size={22} />
          <div className="how-step">
            <WandIcon size={30} />
            <p>Run a Secret Santa<br />draw</p>
          </div>
          <ArrowRight className="how-arrow" size={22} />
          <div className="how-step">
            <GiftIcon size={30} />
            <p>Give a gift!</p>
          </div>
        </div>
      </section>

      <section className="about" id="about">
        <h2>About Giftly</h2>
        <p className="muted" style={{ textAlign: 'center', marginTop: 8 }}>A simple place to organize a gift exchange with friends, family or your team.</p>
        <div className="about-grid">
          {features.map(([icon, title, text]) => (
            <div className="card" key={title}>
              <div style={{ fontSize: 34 }}>{icon}</div>
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="footer">Giftly · Made with ♡ for the holidays</footer>
    </div>
  )
}
