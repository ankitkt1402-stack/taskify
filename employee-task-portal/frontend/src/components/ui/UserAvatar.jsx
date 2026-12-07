import { useState } from "react";

/**
 * UserAvatar
 * Four illustrated avatar SVGs matching the provided design images.
 * Cycles through avatars by user index (or falls back to name hash).
 *
 * Props:
 *   name    – user's display name (used for aria-label & fallback hash)
 *   size    – rendered width/height in px (default 44)
 *   index   – user list index to pick which avatar (0–3, then wraps)
 *   className
 */

function hashName(name = "") {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return h;
}

/* ─────────────────────────────────────────────────────────────
   Avatar 1 — teal bg, dark spiky hair, round glasses, black top
───────────────────────────────────────────────────────────── */
function Avatar1({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      {/* teal circle background */}
      <circle cx="50" cy="50" r="50" fill="#3a8fa3" />

      {/* body / shoulders — black sweater */}
      <ellipse cx="50" cy="95" rx="30" ry="18" fill="#1a1a1a" />
      {/* white collar */}
      <ellipse cx="50" cy="80" rx="9" ry="5" fill="#ffffff" />

      {/* neck */}
      <rect x="43" y="68" width="14" height="14" rx="4" fill="#f5c5a3" />

      {/* head */}
      <ellipse cx="50" cy="55" rx="20" ry="22" fill="#f5c5a3" />

      {/* spiky black hair — multiple triangles + cap */}
      <ellipse cx="50" cy="37" rx="20" ry="10" fill="#1a1a1a" />
      {/* spikes */}
      <polygon points="34,38 30,22 38,34" fill="#1a1a1a" />
      <polygon points="38,34 35,18 42,32" fill="#1a1a1a" />
      <polygon points="43,32 41,15 48,31" fill="#1a1a1a" />
      <polygon points="50,31 50,13 55,30" fill="#1a1a1a" />
      <polygon points="56,32 58,16 62,33" fill="#1a1a1a" />
      <polygon points="62,34 65,20 68,36" fill="#1a1a1a" />

      {/* glasses frames */}
      <circle cx="42" cy="57" r="7" fill="none" stroke="#1a1a1a" strokeWidth="2.5" />
      <circle cx="58" cy="57" r="7" fill="none" stroke="#1a1a1a" strokeWidth="2.5" />
      {/* lens tint */}
      <circle cx="42" cy="57" r="6" fill="#f0a070" fillOpacity="0.45" />
      <circle cx="58" cy="57" r="6" fill="#f0a070" fillOpacity="0.45" />
      {/* bridge */}
      <line x1="49" y1="57" x2="51" y2="57" stroke="#1a1a1a" strokeWidth="2.5" />
      {/* temples */}
      <line x1="35" y1="57" x2="31" y2="55" stroke="#1a1a1a" strokeWidth="2" />
      <line x1="65" y1="57" x2="69" y2="55" stroke="#1a1a1a" strokeWidth="2" />

      {/* eyes behind glasses */}
      <ellipse cx="42" cy="57" rx="3" ry="2.5" fill="#3a2a1a" />
      <ellipse cx="58" cy="57" rx="3" ry="2.5" fill="#3a2a1a" />

      {/* nose */}
      <ellipse cx="50" cy="63" rx="2" ry="1.5" fill="#e0a882" />

      {/* mouth */}
      <path d="M46,67 Q50,70 54,67" stroke="#c07850" strokeWidth="1.5" fill="none" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   Avatar 2 — warm tan bg, dark hair, big smile, grey uniform
───────────────────────────────────────────────────────────── */
function Avatar2({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      {/* warm tan background */}
      <circle cx="50" cy="50" r="50" fill="#d4956a" />

      {/* body / shoulders — grey uniform */}
      <ellipse cx="50" cy="96" rx="28" ry="16" fill="#5a6475" />
      {/* collar tie accent */}
      <ellipse cx="50" cy="82" rx="6" ry="4" fill="#4a90b8" />
      {/* white shirt collar */}
      <path d="M42,82 Q50,78 58,82 Q54,88 50,88 Q46,88 42,82Z" fill="#e8e8e8" />

      {/* neck */}
      <rect x="44" y="68" width="12" height="14" rx="4" fill="#f5c5a3" />

      {/* head */}
      <ellipse cx="50" cy="54" rx="19" ry="21" fill="#f5c5a3" />

      {/* dark hair — swept to sides */}
      <ellipse cx="50" cy="37" rx="19" ry="9" fill="#1a1a1a" />
      <ellipse cx="38" cy="40" rx="8" ry="6" fill="#1a1a1a" />
      <ellipse cx="62" cy="40" rx="8" ry="6" fill="#1a1a1a" />
      <ellipse cx="50" cy="34" rx="15" ry="7" fill="#1a1a1a" />

      {/* closed happy eyes — curved lines */}
      <path d="M39,52 Q42,49 45,52" stroke="#1a1a1a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M55,52 Q58,49 61,52" stroke="#1a1a1a" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* rosy cheeks */}
      <ellipse cx="38" cy="59" rx="5" ry="3" fill="#e88a6a" fillOpacity="0.4" />
      <ellipse cx="62" cy="59" rx="5" ry="3" fill="#e88a6a" fillOpacity="0.4" />

      {/* nose */}
      <ellipse cx="50" cy="61" rx="2" ry="1.5" fill="#e0a882" />

      {/* big open smile */}
      <path d="M41,65 Q50,76 59,65" stroke="#1a1a1a" strokeWidth="1.8" fill="#ff6b6b" />
      <path d="M41,65 Q50,76 59,65" fill="#ff6b6b" />
      {/* teeth */}
      <path d="M43,66 Q50,74 57,66" fill="#ffffff" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   Avatar 3 — bright blue bg, dark navy side-part hair, white tee
───────────────────────────────────────────────────────────── */
function Avatar3({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      {/* bright blue background */}
      <circle cx="50" cy="50" r="50" fill="#4a90e2" />

      {/* body / shoulders — white t-shirt */}
      <ellipse cx="50" cy="97" rx="32" ry="18" fill="#f0f0f0" />

      {/* neck */}
      <rect x="44" y="68" width="12" height="14" rx="4" fill="#f4a98a" />

      {/* head — slightly turned */}
      <ellipse cx="51" cy="54" rx="19" ry="21" fill="#f4a98a" />

      {/* ear */}
      <ellipse cx="69" cy="56" rx="4" ry="5" fill="#f4a98a" />
      <ellipse cx="69" cy="56" rx="2.5" ry="3.5" fill="#e08870" />

      {/* dark navy hair — side part swept right */}
      <ellipse cx="50" cy="37" rx="19" ry="8" fill="#1c2340" />
      <ellipse cx="44" cy="34" rx="14" ry="7" fill="#1c2340" />
      {/* swept side */}
      <path d="M31,38 Q35,30 48,33 Q38,36 35,44Z" fill="#1c2340" />
      <path d="M62,36 Q70,34 71,42 Q66,38 60,42Z" fill="#1c2340" />

      {/* eyes */}
      <ellipse cx="44" cy="54" rx="3.5" ry="3" fill="#2a2a2a" />
      <ellipse cx="58" cy="53" rx="3.5" ry="3" fill="#2a2a2a" />
      {/* eye shine */}
      <circle cx="45.5" cy="53" r="1" fill="#ffffff" />
      <circle cx="59.5" cy="52" r="1" fill="#ffffff" />

      {/* nose — subtle bump */}
      <path d="M50,60 Q52,64 54,63" stroke="#d08060" strokeWidth="1.5" fill="none" strokeLinecap="round" />

      {/* neck shadow / chin */}
      <ellipse cx="51" cy="72" rx="8" ry="3" fill="#e09070" fillOpacity="0.4" />

      {/* subtle smile */}
      <path d="M45,66 Q51,70 57,66" stroke="#c07050" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   Avatar 4 — royal blue bg, black centre-part hair, white tee, no features
───────────────────────────────────────────────────────────── */
function Avatar4({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      {/* royal blue background */}
      <circle cx="50" cy="50" r="50" fill="#1a56db" />

      {/* body — white shirt, only top visible */}
      <ellipse cx="50" cy="98" rx="30" ry="17" fill="#f5f5f5" />

      {/* neck */}
      <rect x="44" y="69" width="12" height="13" rx="4" fill="#f5b896" />
      {/* neck shadow */}
      <ellipse cx="50" cy="80" rx="7" ry="2.5" fill="#e09070" fillOpacity="0.45" />

      {/* head */}
      <ellipse cx="50" cy="55" rx="19" ry="21" fill="#f5b896" />

      {/* ears */}
      <ellipse cx="31" cy="56" rx="3.5" ry="4.5" fill="#f5b896" />
      <ellipse cx="69" cy="56" rx="3.5" ry="4.5" fill="#f5b896" />
      <ellipse cx="31" cy="56" rx="2" ry="3" fill="#e09878" />
      <ellipse cx="69" cy="56" rx="2" ry="3" fill="#e09878" />

      {/* black hair — centre part, full coverage */}
      <ellipse cx="50" cy="37" rx="19" ry="9" fill="#0d0d0d" />
      <ellipse cx="50" cy="34" rx="16" ry="8" fill="#0d0d0d" />
      {/* left side drape */}
      <path d="M31,40 Q30,50 33,56 Q31,46 34,38Z" fill="#0d0d0d" />
      {/* right side drape */}
      <path d="M69,40 Q70,50 67,56 Q69,46 66,38Z" fill="#0d0d0d" />
      {/* centre part highlight */}
      <line x1="50" y1="30" x2="50" y2="38" stroke="#2a2a2a" strokeWidth="1" />

      {/* simplified face — no prominent features, clean minimal look */}
      {/* subtle eye shapes */}
      <ellipse cx="43" cy="54" rx="3" ry="2" fill="#2a1a0a" />
      <ellipse cx="57" cy="54" rx="3" ry="2" fill="#2a1a0a" />

      {/* nose — tiny */}
      <ellipse cx="50" cy="61" rx="1.5" ry="1" fill="#e09070" />

      {/* neck / chin divider */}
      <path d="M42,72 Q50,76 58,72" stroke="#e09070" strokeWidth="1" fill="none" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   Main export — picks avatar by index, falls back to name hash
───────────────────────────────────────────────────────────── */
const AVATARS = [Avatar1, Avatar2, Avatar3, Avatar4];

export function UserAvatar({
  name = "User",
  size = 44,
  index,
  avatarUrl,
  className = "",
}) {
  const [imageError, setImageError] = useState(false);
  const avatarIndex =
    typeof index === "number"
      ? Math.abs(index) % AVATARS.length
      : hashName(name) % AVATARS.length;

  const AvatarComponent = AVATARS[avatarIndex];

  return (
    <span
      aria-label={`Avatar for ${name}`}
      className={className}
      style={{
        display: "inline-flex",
        flexShrink: 0,
        borderRadius: "50%",
        overflow: "hidden",
        width: size,
        height: size,
      }}
    >
      {avatarUrl && !imageError ? (
        <img
          src={avatarUrl}
          alt=""
          onError={() => setImageError(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <AvatarComponent size={size} />
      )}
    </span>
  );
}
