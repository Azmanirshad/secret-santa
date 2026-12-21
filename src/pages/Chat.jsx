import { Send, TreePine, Users } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import Avatar from '../components/Avatar'
import { FadeUp } from '../components/Motion'
import { BackBar, PageShell, RoomGate, useAction, useRoom } from '../components/RoomShell'
import { time } from '../lib/format'
import { sendMessage } from '../lib/api'

function ChatRoom() {
  const { code, room } = useRoom()
  const [text, setText] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const { run, busy, error } = useAction()
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [room.messages.length])

  const send = async (event) => {
    event.preventDefault()
    const message = text.trim()
    if (!message || busy) return
    setText('')
    const sent = await run(async () => { await sendMessage(room, message.slice(0, 1000), anonymous); return true })
    if (!sent) setText(message)
  }

  return (
    <PageShell narrow>
      <FadeUp as="section" className="card chat-card" aria-labelledby="chat-title">
        <BackBar to={`/room/${code}`} title={
          <span className="chat-title">
            <span className="action-icon green small"><TreePine size={18} /></span>
            <span><h1 id="chat-title">Room Chat</h1><small>{room.name}</small></span>
          </span>
        }>
          <span className="chat-count" aria-label={`${room.participants.length} people`}><Users size={18} /> {room.participants.length}</span>
        </BackBar>

        <ol className="messages" aria-live="polite">
          {room.messages.length === 0 && <li className="muted center small">No messages yet. Say hello!</li>}
          <AnimatePresence initial={false}>
            {room.messages.map((m) => {
              const author = room.participants.find((p) => p.id === m.authorId)
              const name = m.anonymous ? 'A Secret Santa' : author?.name ?? 'Former member'
              return (
                <motion.li key={m.id} className={`message${m.mine ? ' mine' : ''}`} layout
                  initial={{ opacity: 0, y: 14, x: m.mine ? 20 : -20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 26 }}>
                  {!m.mine && <Avatar person={author} anonymous={m.anonymous} size={34} />}
                  <div className="bubble">
                    {!m.mine && <span className="bubble-name">{name}</span>}
                    {m.mine && m.anonymous && <span className="bubble-name">Sent as a Secret Santa</span>}
                    <p>{m.text}</p>
                    <time dateTime={m.at}>{time(m.at)}</time>
                  </div>
                </motion.li>
              )
            })}
          </AnimatePresence>
          <li ref={endRef} aria-hidden="true" />
        </ol>

        {room.status === 'closed' ? (
          <p className="waiting">This room is closed.</p>
        ) : (
          <form className="composer" onSubmit={send}>
            <label className="anon-toggle">
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
              Post as a Secret Santa (hide my name)
            </label>
            <div className="composer-row">
              <label htmlFor="message" className="sr-only">Message</label>
              <input id="message" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" autoComplete="off" maxLength={1000} />
              <motion.button type="submit" className="btn btn-red send-btn" aria-label="Send message" disabled={!text.trim() || busy}
                whileTap={{ scale: 0.88, rotate: -12 }}>
                <Send size={20} />
              </motion.button>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
          </form>
        )}
      </FadeUp>
    </PageShell>
  )
}

export default function Chat() {
  return <RoomGate><ChatRoom /></RoomGate>
}
