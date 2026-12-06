import { GiftIcon } from './Icons'
import { Snowflake } from './Art'

export function Postage() {
  return (
    <div className="postage" aria-hidden="true">
      <span className="stamp gift-stamp"><small>GIFTLY</small><GiftIcon size={30} /><small>POST</small></span>
      <span className="stamp snow-stamp"><small>NORTH POLE</small><Snowflake size={32} color="currentColor" /><small>EXPRESS MAIL</small></span>
      <span className="postmark">NORTH POLE<br />✶<br />DEC 25</span>
    </div>
  )
}
