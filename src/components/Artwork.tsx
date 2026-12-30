export function Icon({ name }: { name: "book" | "photo" | "text" | "next" | "help" | "check" | "shield" | "back" | "sound" | "card" }) {
  const paths = {
    book: "M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15",
    photo: "M3 7h4l1.7-3h6.6L17 7h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
    text: "M4 7V4h16v3M12 4v16m-4 0h8",
    next: "m9 5 7 7-7 7",
    back: "m15 5-7 7 7 7",
    help: "M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3v.1",
    check: "m4 12 5 5L20 6",
    shield: "M12 2Q8 5 4 5v6q0 7 8 11 8-4 8-11V5q-4 0-8-3ZM8.5 12l2.5 2.5 5-5",
    sound: "M11 5 6 9H3v6h3l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12",
    card: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 10h10M7 14h6",
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none"
    stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export function NoticeDrawing() {
  return (
    <svg viewBox="0 0 252 160" aria-hidden="true" width="224" height="142">
      <path fill="#eff5e9" d="M20 104C8 64 46 37 79 37c25-40 103-43 130 3 47 1 40 81 12 92-41 15-172 27-201-28Z"/>
      <ellipse cx="128" cy="142" rx="95" ry="7" fill="#dce9d9"/>
      <g fill="#80ac79">
        <path d="M57 135Q5 126 14 101q28-2 43 34M53 119Q21 80 44 67q17 13 9 52"/>
        <path fill="#49825a" d="M46 132Q20 126 8 133q10 14 38-1M197 121q6-37 32-38-1 26-32 38"/>
        <path d="M211 131q16-33 32-22-3 17-32 22"/>
      </g>
      <g transform="rotate(-7 122 77)" strokeLinejoin="round">
        <rect x="68" y="20" width="99" height="123" rx="10" fill="#96b995" stroke="#477655" strokeWidth="2.5"/>
        <path d="M85 12h61l23 23v87q0 9-9 9H85q-9 0-9-9V21q0-9 9-9Z" fill="#fffefa" stroke="#376647" strokeWidth="3"/>
        <path d="M146 12v16q0 7 7 7h16" fill="#cee3c6" stroke="#376647" strokeWidth="2.6"/>
        <path d="M94 37h29" stroke="#386845" strokeWidth="7" strokeLinecap="round"/>
        <path d="M94 56h54M94 70h42M94 84h47M94 98h26" fill="none" stroke="#a4bfa2" strokeWidth="5" strokeLinecap="round"/>
      </g>
      <g transform="rotate(-4 161 96)">
        <path d="m185 112 25 27" stroke="#264e36" strokeWidth="16" strokeLinecap="round"/>
        <path d="m188 115 22 24" stroke="#598968" strokeWidth="9" strokeLinecap="round"/>
        <circle cx="160" cy="87" r="36" fill="#fff" stroke="#28583b" strokeWidth="3"/>
        <circle cx="160" cy="87" r="29" fill="#deefdb" stroke="#83ac88" strokeWidth="2"/>
        <path d="m146 87 10 10 19-21" stroke="#356a44" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      </g>
      <path fill="#e9a737" d="M202 16q1 14 14 15-13 2-14 16-2-14-15-16 13-1 15-15M37 25q1 9 10 10-9 1-10 11-1-10-10-11 9-1 10-10"/>
      <circle cx="222" cy="55" r="4" fill="#efbc56"/>
    </svg>
  );
}
