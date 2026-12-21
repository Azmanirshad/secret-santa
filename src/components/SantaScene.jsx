import { Check, Gift } from 'lucide-react'

function Backdrop() {
  return (
    <svg className="scene-backdrop" viewBox="0 0 600 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="windowGlow">
          <stop offset="0" stopColor="#F2C94C" stopOpacity=".55" />
          <stop offset="1" stopColor="#F2C94C" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* distant trees */}
      <g fill="#10241f" opacity=".9">
        <polygon points="10,440 45,300 80,440" />
        <polygon points="55,450 95,250 135,450" />
        <polygon points="120,450 150,340 180,450" />
      </g>
      {/* house */}
      <circle cx="505" cy="380" r="90" fill="url(#windowGlow)" />
      <rect x="440" y="340" width="130" height="100" fill="#3a2a22" />
      <polygon points="428,345 505,282 582,345" fill="#24170f" />
      <path d="M428 345 L505 282 L582 345 L574 350 L505 294 L436 350 Z" fill="#e8eef8" />
      <rect className="window-glow" x="458" y="362" width="30" height="28" rx="3" fill="#F2C94C" />
      <rect className="window-glow delay" x="522" y="362" width="30" height="28" rx="3" fill="#F2C94C" />
      <rect x="492" y="398" width="24" height="42" rx="3" fill="#24170f" />
      {/* decorated tree */}
      <polygon points="565,450 600,250 640,450" fill="#163a2f" />
      <g className="lights" fill="#F2C94C">
        <circle cx="590" cy="320" r="3" /><circle cx="600" cy="370" r="3" /><circle cx="585" cy="410" r="3" />
      </g>
      <g className="lights delay" fill="#e63946">
        <circle cx="603" cy="300" r="3" /><circle cx="580" cy="360" r="3" /><circle cx="608" cy="420" r="3" />
      </g>
      {/* snowy ground */}
      <path d="M0 448 Q150 420 300 440 T600 436 L600 500 L0 500 Z" fill="#cdd7ea" opacity=".9" />
      <path d="M0 470 Q200 452 400 468 T600 462 L600 500 L0 500 Z" fill="#e8eef8" />
    </svg>
  )
}

export function Santa() {
  return (
    <svg className="santa" viewBox="0 0 400 420" role="img" aria-label="Smiling Santa holding a wrapped green gift">
      <defs>
        <linearGradient id="coat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d62839" />
          <stop offset="1" stopColor="#8d0f1a" />
        </linearGradient>
        <linearGradient id="hat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e63946" />
          <stop offset="1" stopColor="#a4161a" />
        </linearGradient>
        <radialGradient id="skin" cx=".5" cy=".4" r=".6">
          <stop offset="0" stopColor="#ffdcc4" />
          <stop offset="1" stopColor="#f1b48f" />
        </radialGradient>
        <linearGradient id="giftGreen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2d6a4f" />
          <stop offset="1" stopColor="#163d2c" />
        </linearGradient>
      </defs>

      {/* coat and sleeves */}
      <path d="M58 420 C62 330 120 288 200 286 C280 288 338 330 342 420 Z" fill="url(#coat)" />
      <path d="M62 420 C60 382 84 350 116 346 L134 396 Z" fill="#a4161a" />
      <path d="M338 420 C340 382 316 350 284 346 L266 396 Z" fill="#a4161a" />

      {/* head */}
      <circle cx="132" cy="196" r="14" fill="#f1b48f" />
      <circle cx="268" cy="196" r="14" fill="#f1b48f" />
      <ellipse cx="200" cy="190" rx="68" ry="70" fill="url(#skin)" />

      {/* beard */}
      <g fill="#fbf8f3">
        <path d="M130 200 C120 262 152 326 200 338 C248 326 280 262 270 200 C256 224 232 234 200 234 C168 234 144 224 130 200 Z" />
        <circle cx="142" cy="262" r="18" /><circle cx="164" cy="302" r="20" /><circle cx="200" cy="322" r="22" />
        <circle cx="236" cy="302" r="20" /><circle cx="258" cy="262" r="18" />
      </g>

      {/* face */}
      <circle cx="160" cy="210" r="15" fill="#f28482" opacity=".55" />
      <circle cx="240" cy="210" r="15" fill="#f28482" opacity=".55" />
      <g stroke="#3d2b1f" strokeWidth="4" fill="none" strokeLinecap="round">
        <path d="M165 190 q11 -11 22 0" />
        <path d="M213 190 q11 -11 22 0" />
      </g>
      <g fill="#ffffff1f" stroke="#d4a017" strokeWidth="3.5">
        <circle cx="176" cy="187" r="19" />
        <circle cx="224" cy="187" r="19" />
      </g>
      <path d="M195 185 q5 -4 10 0" stroke="#d4a017" strokeWidth="3.5" fill="none" />
      <g stroke="#fbf8f3" strokeWidth="9" strokeLinecap="round" fill="none">
        <path d="M160 166 q16 -9 32 -2" />
        <path d="M208 164 q16 -7 32 2" />
      </g>
      <path d="M188 244 q12 12 24 0" fill="#b23a48" />
      <ellipse cx="200" cy="212" rx="13" ry="11" fill="#ec9a86" />
      <path d="M200 224 C186 214 160 216 148 236 C166 248 188 242 200 232 C212 242 234 248 252 236 C240 216 214 214 200 224 Z" fill="#fff" />

      {/* hat */}
      <path d="M134 140 C130 84 170 52 214 52 C262 52 300 82 322 126 C330 142 334 156 332 172 L312 166 C304 142 292 124 276 114 C282 128 278 136 268 140 Z" fill="url(#hat)" />
      <rect x="116" y="120" width="172" height="38" rx="19" fill="#fbf8f3" />
      <circle cx="332" cy="178" r="20" fill="#fbf8f3" />

      {/* gift */}
      <rect x="132" y="314" width="136" height="100" rx="10" fill="url(#giftGreen)" />
      <rect x="124" y="300" width="152" height="28" rx="8" fill="#2d6a4f" />
      <rect x="190" y="300" width="20" height="114" fill="#d62839" />
      <rect x="132" y="350" width="136" height="16" fill="#d62839" />
      <g stroke="#F2C94C" strokeWidth="2.5" strokeLinecap="round">
        <path d="M238 380 v20 M228 390 h20 M231 383 l14 14 M245 383 l-14 14" />
      </g>
      <path d="M200 302 C176 274 148 282 160 302 C166 312 186 308 200 302 Z" fill="#e63946" />
      <path d="M200 302 C224 274 252 282 240 302 C234 312 214 308 200 302 Z" fill="#e63946" />
      <circle cx="200" cy="302" r="9" fill="#b5121b" />

      {/* mittens */}
      <circle cx="130" cy="368" r="24" fill="#c1121f" />
      <circle cx="270" cy="368" r="24" fill="#c1121f" />
      <ellipse cx="114" cy="388" rx="20" ry="11" fill="#fbf8f3" transform="rotate(-30 114 388)" />
      <ellipse cx="286" cy="388" rx="20" ry="11" fill="#fbf8f3" transform="rotate(30 286 388)" />
    </svg>
  )
}

export default function SantaScene() {
  return (
    <div className="hero-art">
      <div className="hero-glow" />
      <Backdrop />
      <div className="santa-wrap">
        <Santa />
      </div>
      <div className="reveal-badge" aria-hidden="true">
        <span className="reveal-badge-icon"><Gift size={26} /></span>
        <strong>Your Secret Santa</strong>
        <small>Revealed privately</small>
        <span className="reveal-badge-check"><Check size={16} strokeWidth={3} /></span>
      </div>
    </div>
  )
}
