export function InvitePlane() {
  return (
    <svg
      className="invite-plane"
      viewBox="0 0 66 46"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 37q13 6 16-7c1-4-6-4-6 0q0 8 14-2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeDasharray="3.5 3.5"
        strokeLinecap="round"
      />
      <g
        stroke="#233755"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M17 16 57 4 44 39l-9-12-9 6 2-11Z" fill="#fff" />
        <path d="M28 22 56 5 34 26l-8 7Z" fill="#b1c1ff" />
        <path d="M34 26 56 5 44 39Z" fill="#d0d9ff" />
        <path d="m26 33 8-7 3 3Z" fill="#8299ff" />
      </g>
      <path
        d="M22 4v5m-6-3 3 4m42 10 2 2m-5 2 1 4"
        stroke="#e59a27"
        strokeLinecap="round"
        strokeWidth="2.7"
      />
    </svg>
  );
}

export function InviteCheck() {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      className="invite-check"
      viewBox="0 0 24 24"
      fill="none"
    >
      <path
        d="M22 11.5Q21.8 22 12 22 2 22 2 12 2 2 12 2t10 9.5Z"
        fill="#81d6ae"
      />
      <path
        d="m7 12 3 3.5 7-8"
        stroke="#193e3c"
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function InviteEnvelope() {
  return (
    <svg
      className="invite-envelope"
      viewBox="0 0 80 64"
      fill="none"
      aria-hidden="true"
    >
      <path d="M5 47q31 6 58 2l-3 4q-21 6-54 0" fill="#8397f4" opacity=".24" />
      <g
        stroke="#233755"
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="rotate(-8 38 30)"
      >
        <path d="M10 23 33 7q4-3 8 0l23 16v29H10Z" fill="#9aaeff" />
        <path d="M17 37V14q0-2 3-2h35q2 0 2 3v23" fill="#fff" />
        <path d="M26 21h20m-20 6h11" stroke="#9aaeff" />
        <path d="m10 23 27 17 27-17v26q0 4-4 4H14q-4 0-4-3Z" fill="#bac6ff" />
        <path d="m11 52 22-15q4-3 8 0l21 15" fill="#dce3ff" />
        <circle cx="60" cy="42" r="11.5" fill="#ffca67" />
        <path d="m60 36v7m0 4h.15" strokeWidth="3" />
      </g>
      <path
        d="M63 17l4-7m2 12 8-3M8 15l-5-3"
        stroke="#e59a27"
        strokeLinecap="round"
        strokeWidth="3"
      />
    </svg>
  );
}

export function RetryArrow() {
  return (
    <svg
      aria-hidden="true"
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 10a8 8 0 1 0-.7 6M20 4v6h-6" />
    </svg>
  );
}

export function OfflineSignal() {
  return (
    <svg
      aria-hidden="true"
      className="offline-signal"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.15"
      strokeLinecap="round"
    >
      <path d="M3 3l18 18M2 9q2-2 4-2.5m4-1q6-1 12 3.5M5.4 13q2.4-2 5-2.3M9 16a5 5 0 0 1 5-1.1M12 19.6h.12" />
    </svg>
  );
}

export function DraftNote() {
  return (
    <svg
      viewBox="0 0 50 42"
      className="draft-note"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g stroke="#21324b" strokeWidth="2" transform="rotate(-8 20 23)">
        <path
          d="M9 7h20q2 0 2 3v24q0 2-2 2H8q-2 0-2-2V10q0-3 3-3"
          fill="#fff"
        />
        <path d="M12 15h12m-12 6h7" stroke="#9badf6" />
        <path d="m18 31 3-8 15-16q2-2 4 0l2 2q1 1 0 3L26 28Z" fill="#ffd668" />
        <path d="M33 11 39 16l4-4q1-2 0-3l-3-3q-2-1-4 1Z" fill="#ffa384" />
        <path d="m18 31 3-8 5 5Z" fill="#ffeacb" />
      </g>
      <path d="m8 2 1 3M3 6l3 1" stroke="#e59a27" strokeWidth="2" />
    </svg>
  );
}
