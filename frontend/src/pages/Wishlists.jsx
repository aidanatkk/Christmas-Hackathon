import { Link, useParams } from 'react-router-dom'
import { getRecipientWishlist } from "../services/wishlistService"
import { WishRow } from "./Wishlist"
import { Empty, ErrorBox, Loader } from '../components/ui'
import { useLoad } from '../hooks/useLoad'
import { listGroups } from '../services/groupService'
import { t, useLanguage } from '../lib/i18n'

export default function Wishlists() {
  useLanguage()
  const { data: groups, error, loading, reload } = useLoad(listGroups, [])
  return (
    <section className="stack">
      <h1>{t('Wishlists')}</h1>
      {loading && <Loader />}
      <ErrorBox error={error} onRetry={reload} />
      {groups?.length === 0 && <Empty title={t('No groups yet')} text={t('Create your first group or join one with an invite code.')}><Link to="/join">{t('Join Group')}</Link></Empty>}
      {groups?.map(group => (
        <article className="card stack" key={group.id}>
          <h2>{group.name}</h2>
          <div className="row wrap">
            <Link className="btn" to={'/groups/' + group.id + '/wishlist'}>{t('My wishlist')}</Link>
            {group.status === 'pending'
              ? <p className="muted">{t('Available after the draw')}</p>
              : <Link className="btn btn-outline" to={'/groups/' + group.id + '/recipient-wishlist'}>{t('Recipient’s wishlist')}</Link>}
          </div>
        </article>
      ))}
    </section>
  )
}

export function RecipientWishlist() {
  useLanguage()
  const { id } = useParams()
  const { data, error, loading, reload } = useLoad(() => getRecipientWishlist(id), [id])
  return (
    <section className="stack">
      <Link className="back" to="/wishlists">← {t('Wishlists')}</Link>
      <div className="card recipient-letter stack">
        <h1>{t('Recipient’s wishlist')}</h1>
        {loading && <Loader />}
        <ErrorBox error={error} onRetry={reload} />
        {data && <>
          <h2>{data.name}</h2>
          {data.items.map(item => <WishRow key={item.id} item={item} />)}
          {!data.items.length && <Empty title={t('Wishlist is empty')} />}
          {data.note && <p>{data.note}</p>}
        </>}
      </div>
    </section>
  )
}
