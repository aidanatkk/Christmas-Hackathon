const KEY = 'giftly-mock-v2'
const SESSION = 'giftly-mock-session'
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

let listeners = []

function uid() {
  return crypto.randomUUID()
}

function now() {
  return new Date().toISOString()
}

function daysFromNow(n) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  d.setHours(18, 0, 0, 0)
  return d.toISOString()
}

function newCode(db) {
  let code = ''
  do {
    code = ''
    for (let i = 0; i < 6; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]
  } while (db.groups.some(g => g.invite_code === code))
  return code
}

function seed() {
  const people = [
    ['Dilnaz', 0], ['Arai', 2], ['Aidana', 3], ['Madina', 4], ['Aruzhan', 5], ['Timur', 1],
    ['Daniyar', 6], ['Nurlan', 7], ['Yerlan', 8], ['Kamila', 9], ['Aliya', null], ['Asel', null]
  ]
  const users = people.map(([n, img]) => ({
    id: uid(),
    name: n,
    email: n.toLowerCase() + '@demo.kz',
    password: 'demo1234',
    avatar_url: img === null ? null : '/img/avatar-' + img + '.png',
    created_at: now()
  }))
  const by = {}
  users.forEach(u => { by[u.name] = u })
  const db = { users, groups: [], members: [], exclusions: [], pairs: [], wishlists: [], items: [], messages: [] }

  function addGroup(data, names) {
    const g = { id: uid(), created_at: now(), currency: 'KZT', ...data, organizer_id: by[names[0]].id }
    db.groups.push(g)
    names.forEach((n, i) => db.members.push({
      id: uid(), group_id: g.id, user_id: by[n].id, role: i === 0 ? 'organizer' : 'member', joined_at: now()
    }))
    return g
  }

  function drawCycle(g, names, done) {
    names.forEach((n, i) => db.pairs.push({
      id: uid(), group_id: g.id, giver_id: by[n].id, receiver_id: by[names[(i + 1) % names.length]].id,
      purchased: done || i % 3 === 1, received: !!done
    }))
  }

  function wishes(g, name, note, list) {
    const w = { id: uid(), group_id: g.id, user_id: by[name].id, note, updated_at: now() }
    db.wishlists.push(w)
    list.forEach(([title, description, priority, price, link]) => db.items.push({
      id: uid(), wishlist_id: w.id, title, description, priority, price: price || null, link: link || '', created_at: now()
    }))
  }

  const aituNames = ['Timur', 'Dilnaz', 'Arai', 'Aidana', 'Madina', 'Aruzhan', 'Daniyar', 'Nurlan', 'Yerlan', 'Kamila', 'Aliya', 'Asel']
  const aitu = addGroup({
    name: 'AITU Secret Santa 🎄',
    description: 'Gift exchange at the university New Year party',
    budget: 10000,
    draw_date: daysFromNow(-1),
    exchange_date: daysFromNow(20),
    invite_code: 'AITU26',
    status: 'drawn'
  }, aituNames)
  drawCycle(aitu, ['Dilnaz', 'Arai', 'Aidana', 'Madina', 'Aruzhan', 'Timur', 'Daniyar', 'Nurlan', 'Yerlan', 'Kamila', 'Aliya', 'Asel'])

  wishes(aitu, 'Dilnaz', 'Size S, no sweets please', [
    ['Wireless headphones', 'White, preferably', 'high', 9000],
    ['Aesthetic notebook', 'Any neutral color', 'medium', 3500],
    ['Matcha set', 'For cozy nights ♡', 'low', 6000]
  ])
  wishes(aitu, 'Arai', 'I love calm colors and cozy things', [
    ['Scented candle', 'Vanilla or cinnamon', 'high', 5000],
    ['Cozy socks', 'Size 37, something funny', 'medium', 2500],
    ['Book: The Little Prince', 'Any nice edition', 'low', 4000]
  ])
  const ideas = [
    ['Board game', 'Something for 4+ players'], ['Coffee beans', 'Medium roast'], ['Warm scarf', 'Dark green or beige'],
    ['Desk plant', 'Easy to care for'], ['Puzzle 1000', 'Landscapes'], ['Phone stand', 'Wooden'],
    ['Lip balm set', 'Natural'], ['Tea sampler', 'Green or herbal'], ['Mug', 'Big, for cocoa'], ['Notebook', 'Dotted pages']
  ]
  aituNames.filter(n => n !== 'Dilnaz' && n !== 'Arai').forEach((n, i) => wishes(aitu, n, '', [[ideas[i][0], ideas[i][1], 'medium', 5000]]))

  const santa = db.pairs.find(p => p.group_id === aitu.id && p.receiver_id === by.Dilnaz.id)
  const t1 = new Date()
  t1.setHours(20, 14, 0, 0)
  const t2 = new Date(t1)
  t2.setMinutes(15)
  db.messages.push({ id: uid(), pair_id: santa.id, sender_id: santa.giver_id, content: 'Hey! Do you prefer something practical or aesthetic? ♡', created_at: t1.toISOString() })
  db.messages.push({ id: uid(), pair_id: santa.id, sender_id: by.Dilnaz.id, content: 'Aesthetic things! ✨', created_at: t2.toISOString() })

  addGroup({
    name: 'Friends Christmas',
    description: 'Our little tradition since school',
    budget: 5000,
    draw_date: daysFromNow(4),
    exchange_date: daysFromNow(18),
    invite_code: 'XMAS26',
    status: 'pending'
  }, ['Dilnaz', 'Arai', 'Timur', 'Madina', 'Daniyar', 'Asel'])

  const old = addGroup({
    name: 'Family New Year 2025',
    description: 'Last year with the family',
    budget: 15000,
    draw_date: daysFromNow(-40),
    exchange_date: daysFromNow(-25),
    invite_code: 'FAM725',
    status: 'completed'
  }, ['Aidana', 'Dilnaz', 'Nurlan', 'Kamila'])
  drawCycle(old, ['Aidana', 'Nurlan', 'Dilnaz', 'Kamila'], true)

  return db
}

function load() {
  const raw = localStorage.getItem(KEY)
  if (raw) return JSON.parse(raw)
  const db = seed()
  save(db)
  return db
}

function save(db) {
  localStorage.setItem(KEY, JSON.stringify(db))
}

function currentUserId() {
  return localStorage.getItem(SESSION)
}

function notify() {
  listeners.forEach(cb => cb())
}

function wait() {
  return new Promise(r => setTimeout(r, 120))
}

function ok(data, status = 200) {
  return { status, data }
}

function fail(status, detail) {
  return { status, data: { detail } }
}

function profile(db, u) {
  return { id: u.id, name: u.name, avatar_url: u.avatar_url, email: u.email, created_at: u.created_at }
}

function groupOut(db, g, userId) {
  const m = db.members.find(x => x.group_id === g.id && x.user_id === userId)
  return {
    ...g,
    my_role: m ? m.role : 'member',
    member_count: db.members.filter(x => x.group_id === g.id).length,
    invite_link: location.origin + '/join/' + g.invite_code
  }
}

function checkGroupBody(body, partial) {
  const allowed = ['name', 'description', 'budget', 'currency', 'draw_date', 'exchange_date']
  const extra = Object.keys(body).filter(k => !allowed.includes(k))
  if (extra.length) return 'Unknown field: ' + extra[0]
  if (!partial || 'name' in body) {
    if (!body.name || !String(body.name).trim()) return 'Name must not be empty'
    if (body.name.length > 100) return 'Name is too long'
  }
  if (body.description && body.description.length > 500) return 'Description is too long'
  if (!partial || 'budget' in body) {
    if (!(Number(body.budget) > 0)) return 'Budget must be greater than 0'
  }
  if ('currency' in body && !/^[A-Z]{3}$/.test(body.currency)) return 'Currency must be 3 letters'
  if (!partial) {
    if (!body.draw_date || !body.exchange_date) return 'Dates are required'
  }
  return null
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makePairs(ids, blocked) {
  const givers = shuffle(ids)
  const used = new Set()
  const result = {}

  function step(i) {
    if (i === givers.length) return true
    const giver = givers[i]
    for (const r of shuffle(ids)) {
      if (r === giver || used.has(r) || blocked.has(giver + ':' + r)) continue
      used.add(r)
      result[giver] = r
      if (step(i + 1)) return true
      used.delete(r)
      delete result[giver]
    }
    return false
  }

  return step(0) ? result : null
}

function route(db, me, method, path, body) {
  let m

  if (path === '/me') {
    const u = db.users.find(x => x.id === me)
    if (method === 'GET') return ok(profile(db, u))
    if (method === 'PATCH') {
      const keys = Object.keys(body)
      if (!keys.length) return fail(400, 'Nothing to update')
      if ('name' in body) {
        const name = String(body.name || '').trim()
        if (!name || name.length > 50) return fail(422, 'Name must be 1-50 characters')
        u.name = name
      }
      if ('avatar_url' in body) u.avatar_url = body.avatar_url
      return ok(profile(db, u))
    }
    if (method === 'DELETE') {
      const active = db.members.some(x => {
        if (x.user_id !== me) return false
        const g = db.groups.find(y => y.id === x.group_id)
        return g.status === 'drawn' && new Date(g.exchange_date) > new Date()
      })
      if (active) return fail(409, 'You are in an active exchange')
      db.groups.filter(g => g.organizer_id === me).forEach(g => {
        db.members = db.members.filter(x => x.group_id !== g.id)
      })
      db.groups = db.groups.filter(g => g.organizer_id !== me)
      db.members = db.members.filter(x => x.user_id !== me)
      db.users = db.users.filter(x => x.id !== me)
      localStorage.removeItem(SESSION)
      return ok({ detail: 'Account deleted' })
    }
  }

  if (path === '/groups' && method === 'GET') {
    const ids = db.members.filter(x => x.user_id === me).map(x => x.group_id)
    return ok(db.groups.filter(g => ids.includes(g.id)).map(g => groupOut(db, g, me)))
  }

  if (path === '/groups' && method === 'POST') {
    const err = checkGroupBody(body, false)
    if (err) return fail(422, err)
    if (new Date(body.exchange_date) <= new Date(body.draw_date)) return fail(422, 'exchange_date must be after draw_date')
    if (new Date(body.exchange_date) <= new Date()) return fail(400, 'exchange_date must be in the future')
    const g = {
      id: uid(),
      name: body.name.trim(),
      description: body.description ? body.description.trim() : null,
      organizer_id: me,
      budget: Number(body.budget),
      currency: body.currency || 'KZT',
      draw_date: body.draw_date,
      exchange_date: body.exchange_date,
      invite_code: newCode(db),
      status: 'pending',
      created_at: now()
    }
    db.groups.push(g)
    db.members.push({ id: uid(), group_id: g.id, user_id: me, role: 'organizer', joined_at: now() })
    return ok(groupOut(db, g, me), 201)
  }

  if (path === '/groups/join' && method === 'POST') {
    const code = String(body.invite_code || '').trim().toUpperCase()
    const g = db.groups.find(x => x.invite_code === code)
    if (!g) return fail(404, 'Invalid invite code')
    const already = db.members.some(x => x.group_id === g.id && x.user_id === me)
    if (!already) {
      if (g.status !== 'pending') return fail(409, 'The draw already happened, you cannot join')
      db.members.push({ id: uid(), group_id: g.id, user_id: me, role: 'member', joined_at: now() })
    }
    return ok({ ...groupOut(db, g, me), already_member: already })
  }

  m = path.match(/^\/groups\/([^/]+)(\/.*)?$/)
  if (!m) return fail(404, 'Not found')
  const gid = m[1]
  const rest = m[2] || ''
  const g = db.groups.find(x => x.id === gid)
  const mem = g && db.members.find(x => x.group_id === gid && x.user_id === me)
  if (!g || !mem) return fail(404, 'Group not found')
  const isOrg = mem.role === 'organizer'
  const myPair = db.pairs.find(x => x.group_id === gid && x.giver_id === me)
  const santaPair = db.pairs.find(x => x.group_id === gid && x.receiver_id === me)

  if (rest === '' && method === 'GET') return ok(groupOut(db, g, me))

  if (rest === '' && method === 'PATCH') {
    if (!isOrg) return fail(403, 'Only the organizer can do this')
    const err = checkGroupBody(body, true)
    if (err) return fail(422, err)
    const keys = Object.keys(body)
    if (!keys.length) return fail(400, 'Nothing to update')
    if (g.status !== 'pending' && keys.some(k => !['name', 'description', 'exchange_date'].includes(k))) {
      return fail(409, 'After the draw you can only change name, description and exchange date')
    }
    const draw = body.draw_date || g.draw_date
    const exch = body.exchange_date || g.exchange_date
    if (new Date(exch) <= new Date(draw)) return fail(422, 'exchange_date must be after draw_date')
    keys.forEach(k => { g[k] = k === 'budget' ? Number(body[k]) : body[k] })
    return ok(groupOut(db, g, me))
  }

  if (rest === '/leave' && method === 'POST') {
    if (isOrg) return fail(409, 'The organizer cannot leave the group')
    if (g.status !== 'pending') return fail(409, 'You cannot leave after the draw')
    db.members = db.members.filter(x => x !== mem)
    db.exclusions = db.exclusions.filter(x => !(x.group_id === gid && (x.user_id === me || x.excluded_user_id === me)))
    db.wishlists = db.wishlists.filter(x => !(x.group_id === gid && x.user_id === me))
    return ok({ detail: 'You left the group' })
  }

  if (rest === '/members' && method === 'GET') {
    return ok(db.members.filter(x => x.group_id === gid).map(x => {
      const u = db.users.find(y => y.id === x.user_id)
      return { user_id: x.user_id, name: u.name, avatar_url: u.avatar_url, role: x.role, joined_at: x.joined_at }
    }))
  }

  if (rest === '/exclusions' && method === 'GET') {
    return ok(db.exclusions.filter(x => x.group_id === gid))
  }

  if (rest === '/exclusions' && method === 'POST') {
    if (!isOrg) return fail(403, 'Only the organizer can do this')
    if (g.status !== 'pending') return fail(409, 'The draw already happened')
    const ids = db.members.filter(x => x.group_id === gid).map(x => x.user_id)
    if (!ids.includes(body.user_id) || !ids.includes(body.excluded_user_id)) return fail(400, 'Both people must be in the group')
    if (body.user_id === body.excluded_user_id) return fail(400, 'Pick two different people')
    if (db.exclusions.some(x => x.group_id === gid && x.user_id === body.user_id && x.excluded_user_id === body.excluded_user_id)) {
      return fail(409, 'This rule already exists')
    }
    const e = { id: uid(), group_id: gid, user_id: body.user_id, excluded_user_id: body.excluded_user_id, created_at: now() }
    db.exclusions.push(e)
    return ok(e, 201)
  }

  m = rest.match(/^\/exclusions\/([^/]+)$/)
  if (m && method === 'DELETE') {
    if (!isOrg) return fail(403, 'Only the organizer can do this')
    if (g.status !== 'pending') return fail(409, 'The draw already happened')
    db.exclusions = db.exclusions.filter(x => x.id !== m[1])
    return ok({ detail: 'Removed' })
  }

  if (rest === '/draw' && method === 'POST') {
    if (!isOrg) return fail(403, 'Only the organizer can do this')
    if (g.status !== 'pending') return fail(409, 'The draw already happened')
    const ids = db.members.filter(x => x.group_id === gid).map(x => x.user_id)
    if (ids.length < 3) return fail(400, 'You need at least 3 participants')
    const blocked = new Set(db.exclusions.filter(x => x.group_id === gid).map(x => x.user_id + ':' + x.excluded_user_id))
    const pairs = makePairs(ids, blocked)
    if (!pairs) return fail(400, 'Draw is impossible with these exclusions')
    Object.keys(pairs).forEach(giver => db.pairs.push({
      id: uid(), group_id: gid, giver_id: giver, receiver_id: pairs[giver], purchased: false, received: false
    }))
    g.status = 'drawn'
    return ok({ success: true, status: 'drawn', participant_count: ids.length })
  }

  if (rest === '/draw-status' && method === 'GET') {
    return ok({ status: g.status, participant_count: db.members.filter(x => x.group_id === gid).length })
  }

  if (rest === '/my-recipient' && method === 'GET') {
    if (!myPair) return fail(404, 'The draw has not happened yet')
    const u = db.users.find(x => x.id === myPair.receiver_id)
    return ok({ receiver_id: u.id, name: u.name, avatar_url: u.avatar_url })
  }

  function wishlistOf(userId, create) {
    let w = db.wishlists.find(x => x.group_id === gid && x.user_id === userId)
    if (!w && create) {
      w = { id: uid(), group_id: gid, user_id: userId, note: '', updated_at: now() }
      db.wishlists.push(w)
    }
    return w
  }

  function wishlistOut(w, userId) {
    if (!w) return { id: null, user_id: userId, note: '', items: [] }
    return { ...w, items: db.items.filter(x => x.wishlist_id === w.id) }
  }

  function checkItem(item, partial) {
    if (!partial || 'title' in item) {
      if (!item.title || !String(item.title).trim()) return 'Title is required'
      if (item.title.length > 200) return 'Title is too long'
    }
    if (item.link && !/^https?:\/\//.test(item.link)) return 'Link must start with http:// or https://'
    if (item.price != null && item.price !== '' && Number(item.price) < 0) return 'Price must be positive'
    if (item.priority && !['high', 'medium', 'low'].includes(item.priority)) return 'Wrong priority'
    return null
  }

  if (rest === '/wishlist' && method === 'GET') {
    return ok(wishlistOut(wishlistOf(me, false), me))
  }

  if (rest === '/wishlist' && method === 'PATCH') {
    const w = wishlistOf(me, true)
    if ('note' in body) w.note = String(body.note || '').slice(0, 1000)
    w.updated_at = now()
    return ok(wishlistOut(w, me))
  }

  if (rest === '/wishlist/items' && method === 'POST') {
    const err = checkItem(body, false)
    if (err) return fail(422, err)
    const w = wishlistOf(me, true)
    const item = {
      id: uid(),
      wishlist_id: w.id,
      title: body.title.trim(),
      description: body.description ? String(body.description).trim().slice(0, 300) : '',
      link: body.link || '',
      price: body.price === '' || body.price == null ? null : Number(body.price),
      priority: body.priority || 'medium',
      created_at: now()
    }
    db.items.push(item)
    return ok(item, 201)
  }

  m = rest.match(/^\/wishlist\/items\/([^/]+)$/)
  if (m) {
    const w = wishlistOf(me, false)
    const item = w && db.items.find(x => x.id === m[1] && x.wishlist_id === w.id)
    if (!item) return fail(404, 'Item not found')
    if (method === 'PATCH') {
      const err = checkItem(body, true)
      if (err) return fail(422, err)
      ;['title', 'description', 'link', 'price', 'priority'].forEach(k => {
        if (k in body) item[k] = k === 'price' ? (body.price === '' || body.price == null ? null : Number(body.price)) : body[k]
      })
      return ok(item)
    }
    if (method === 'DELETE') {
      db.items = db.items.filter(x => x !== item)
      return ok({ detail: 'Deleted' })
    }
  }

  if (rest === '/recipient-wishlist' && method === 'GET') {
    if (!myPair) return fail(404, 'The draw has not happened yet')
    const u = db.users.find(x => x.id === myPair.receiver_id)
    return ok({ ...wishlistOut(wishlistOf(u.id, false), u.id), name: u.name })
  }

  if (rest === '/chats' && method === 'GET') {
    const list = []
    if (myPair) {
      const u = db.users.find(x => x.id === myPair.receiver_id)
      list.push({ id: myPair.id, type: 'recipient', title: u.name, subtitle: 'You are their Secret Santa', avatar_url: u.avatar_url })
    }
    if (santaPair) list.push({ id: santaPair.id, type: 'santa', title: 'Secret Santa', subtitle: 'Your Santa is anonymous', avatar_url: null })
    return ok(list)
  }

  m = rest.match(/^\/chats\/([^/]+)\/messages$/)
  if (m) {
    const pair = [myPair, santaPair].find(x => x && x.id === m[1])
    if (!pair) return fail(404, 'Chat not found')
    if (method === 'GET') {
      return ok(db.messages.filter(x => x.pair_id === pair.id).map(x => ({
        id: x.id,
        content: x.content,
        is_mine: x.sender_id === me,
        sender_label: x.sender_id === pair.giver_id ? 'Secret Santa' : db.users.find(u => u.id === pair.receiver_id).name,
        created_at: x.created_at
      })))
    }
    if (method === 'POST') {
      const text = String(body.content || '').trim()
      if (!text) return fail(422, 'Message is empty')
      if (text.length > 1000) return fail(422, 'Message is too long')
      const msg = { id: uid(), pair_id: pair.id, sender_id: me, content: text, created_at: now() }
      db.messages.push(msg)
      return ok({
        id: msg.id,
        content: msg.content,
        is_mine: true,
        sender_label: me === pair.giver_id ? 'Secret Santa' : db.users.find(u => u.id === me).name,
        created_at: msg.created_at
      }, 201)
    }
  }

  if (rest === '/gift-status' && method === 'GET') {
    if (!myPair) return fail(404, 'The draw has not happened yet')
    return ok({
      giving: { purchased: myPair.purchased, received: myPair.received },
      receiving: santaPair ? { purchased: santaPair.purchased, received: santaPair.received } : null
    })
  }

  if (rest === '/gift-status/purchased' && method === 'PATCH') {
    if (!myPair) return fail(404, 'The draw has not happened yet')
    myPair.purchased = true
    return ok({ purchased: true, received: myPair.received })
  }

  if (rest === '/gift-status/received' && method === 'PATCH') {
    if (!santaPair) return fail(404, 'The draw has not happened yet')
    santaPair.received = true
    const all = db.pairs.filter(x => x.group_id === gid)
    if (all.every(x => x.received)) g.status = 'completed'
    return ok({ purchased: santaPair.purchased, received: true })
  }

  if (rest === '/progress' && method === 'GET') {
    const all = db.pairs.filter(x => x.group_id === gid)
    const memberIds = db.members.filter(x => x.group_id === gid).map(x => x.user_id)
    const filled = memberIds.filter(memberId => {
      const w = db.wishlists.find(x => x.group_id === gid && x.user_id === memberId)
      return w && db.items.some(i => i.wishlist_id === w.id)
    })
    return ok({
      total: all.length,
      purchased: all.filter(x => x.purchased).length,
      received: all.filter(x => x.received).length,
      members: memberIds.length,
      wishlists_filled: filled.length
    })
  }

  if (rest === '/reveal' && method === 'GET') {
    if (g.status !== 'completed' && new Date(g.exchange_date) > new Date()) {
      return fail(409, 'Reveal opens after the exchange day or when everyone got their gifts')
    }
    return ok(db.pairs.filter(x => x.group_id === gid).map(x => {
      const s = db.users.find(u => u.id === x.giver_id)
      const r = db.users.find(u => u.id === x.receiver_id)
      return {
        santa_id: s.id, santa: s.name, santa_avatar: s.avatar_url,
        recipient_id: r.id, recipient: r.name, recipient_avatar: r.avatar_url
      }
    }))
  }

  return fail(404, 'Not found')
}

export async function mockRequest(method, path, body) {
  await wait()
  const db = load()
  const me = currentUserId()
  if (!me || !db.users.some(u => u.id === me)) return fail(401, 'Not authenticated')
  const res = route(db, me, method, path, body || {})
  save(db)
  if (path === '/me' && method === 'DELETE' && res.status === 200) notify()
  return JSON.parse(JSON.stringify(res))
}

export const mockAuth = {
  async signUp(name, email, password) {
    await wait()
    const db = load()
    email = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email')
    if (password.length < 6) throw new Error('Password should be at least 6 characters')
    if (db.users.some(u => u.email === email)) throw new Error('User already registered')
    const u = { id: uid(), name: name.trim() || email.split('@')[0], email, password, avatar_url: null, created_at: now() }
    db.users.push(u)
    save(db)
    localStorage.setItem(SESSION, u.id)
    notify()
    return u
  },
  async signIn(email, password) {
    await wait()
    const db = load()
    const u = db.users.find(x => x.email === email.trim().toLowerCase() && x.password === password)
    if (!u) throw new Error('Invalid login credentials')
    localStorage.setItem(SESSION, u.id)
    notify()
    return u
  },
  async signOut() {
    localStorage.removeItem(SESSION)
    notify()
  },
  async hasSession() {
    const db = load()
    const me = currentUserId()
    return !!me && db.users.some(u => u.id === me)
  },
  onChange(cb) {
    listeners.push(cb)
    return () => { listeners = listeners.filter(x => x !== cb) }
  },
  demoUsers() {
    return load().users.filter(u => u.email.endsWith('@demo.kz')).slice(0, 6).map(u => ({ name: u.name, email: u.email, avatar_url: u.avatar_url }))
  },
  reset() {
    localStorage.removeItem(KEY)
    localStorage.removeItem(SESSION)
    notify()
  }
}
