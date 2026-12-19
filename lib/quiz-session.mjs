import { randomBytes, createHash, createCipheriv, createDecipheriv } from 'node:crypto'
import quiz from '../1000-lives/engine.js'

const hour = 3600000
const random = () => randomBytes(32).toString('hex')
const hash = value => createHash('sha256').update(value).digest('hex')
const rates = new Map()
const deny = (status, message) => { throw Object.assign(new Error(message), { status }) }
const invalid = () => deny(403, 'Use the browser you joined with or ask for a new link.')
function limit(bucket, max) {
  const now = Date.now()
  if (rates.size > 2000) for (const [key, r] of rates) if (r.until < now) rates.delete(key)
  let r = rates.get(bucket)
  if (!r || r.until < now) rates.set(bucket, r = { count: 0, until: now + 60000 })
  if (++r.count > max) deny(429, 'Please try again in a minute.')
}

// The invitation fragment carries the room key. Each member has a distinct
// authorization token. Neither the key nor raw tokens are stored in Blob.
function seal(room, key) {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv)
  c.setAAD(Buffer.from(room.id))
  return Buffer.concat([iv, c.update(JSON.stringify(room)), c.final(), c.getAuthTag()])
}
function open(bytes, id, key) {
  try {
    const c = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), bytes.subarray(0, 12))
    c.setAAD(Buffer.from(id))
    c.setAuthTag(bytes.subarray(-16))
    return JSON.parse(Buffer.concat([c.update(bytes.subarray(12, -16)), c.final()]))
  } catch { invalid() }
}

export function createQuiz(storage, origin, now = Date.now) {
  return async function handle(request) {
    const headers = new Headers({'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff'})
    const reply = (body, status = 200) => Response.json(body, {headers, status})
    try {
      if (request.method !== 'POST' || request.headers.get('origin') !== origin ||
          request.headers.get('content-type') !== 'application/json') invalid()
      const ip = request.headers.get('x-real-ip') || 'local'
      limit(ip, 450)
      const raw = await request.text()
      if (raw.length > 4096) deny(413, 'Request too large.')
      let data
      try { data = JSON.parse(raw) } catch {}
      const action = data?.action
      if (!['new','join','status','submit','request','delete'].includes(action)) invalid()
      const fresh = action === 'new'
      if (fresh) limit('new:' + ip, 12)
      const id = fresh ? randomBytes(16).toString('hex') : data.id
      if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id)) invalid()
      const path = 'sessions/' + id
      const name = '__Secure-lives_' + id
      const cookie = (request.headers.get('cookie') || '').split(/;\s*/).find(v => v.startsWith(name + '='))?.slice(name.length+1)
      const [storedKey, existing] = (cookie || '').split('.')
      const key = fresh ? random() : storedKey || (action === 'join' && data.code)
      if (typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) invalid()
      const token = fresh || !existing ? random() : existing
      const setCookie = value => headers.set('Set-Cookie', name + '=' + value +
        '; Path=/api/pair-quiz; Secure; HttpOnly; SameSite=Strict; Max-Age=' + (value ? 432000 : 0))
      for (let attempt=0; attempt<4; attempt++) {
        const record = fresh ? null : await storage.get(path, {access:'private', useCache:false})
        if (!fresh && !record) deny(410, 'This session has ended.')
        const room = fresh ? {id, members:[hash(token),null], answers:[null,null], requests:[false,false],
          until:null, expires:now()+48*hour} :
          open(Buffer.from(await new Response(record.stream).arrayBuffer()), id, key)
        if (room.expires <= now()) deny(410, 'This session has expired.')
        let role = room.members.indexOf(hash(token))
        let change = fresh
        if (action==='join' && role<0 && !room.members[1] && data.code===key) {
          role=1
          room.members[1]=hash(token)
          change=true
        }
        if (role<0) invalid()
        if (action==='submit') {
          const deck=quiz.prompts(false)
          if (data.consent!==true || !data.answers || !deck.every(q=>quiz.valid(q,data.answers[q.id])))
            deny(400,'Complete all ten questions and agree to share.')
          const answer=Object.fromEntries(deck.map(q=>[q.id,data.answers[q.id]]))
          if (room.answers[role] && JSON.stringify(room.answers[role])!==JSON.stringify(answer))
            deny(409,'You already submitted. Refresh to see the result.')
          if (!room.answers[role]) {
            room.answers[role]=answer
            change=true
            if (room.answers.every(Boolean)) room.expires=now()+48*hour
          }
        }
        const done=room.answers.every(Boolean)
        if (action==='request' && !room.requests[role]) {
          if (!done) deny(409,'Wait for both answers first.')
          room.requests[role]=true
          change=true
          if (room.requests.every(Boolean)) {
            room.until=now()+12*hour
            room.expires=Math.max(room.expires,room.until)
          }
        }
        try {
          if (action==='delete') {
            await storage.del(record.blob.url,{ifMatch:record.blob.etag})
            setCookie('')
            return reply({deleted:true})
          }
          if (change) await storage.put(path,seal(room,key),{
            access:'private', addRandomSuffix:false, ttlDays:2,
            ...(fresh?{}:{allowOverwrite:true,ifMatch:record.blob.etag})
          })
        } catch (e) {
          if (e instanceof storage.BlobPreconditionFailedError && !fresh) continue
          throw e
        }
        if (fresh || action==='join') setCookie(key+'.'+token)
        return reply({id,role,expires:room.expires,now:now(),joined:!!room.members[1],
          invite:role===0 && !room.members[1]?key:null, submitted:room.answers.map(Boolean),
          answers:done?room.answers:undefined,requests:room.requests,until:room.until})
      }
      deny(409,'Session changed. Please retry.')
    } catch (err) {
      return reply({error:err.status ? err.message : 'Session service unavailable. Please retry.'},err.status || 503)
    }
  }
}
