"use client";

const nodes = [
  { cls: "orbit-a", r: 150, label: "Meeting notes", a: 20 },
  { cls: "orbit-b", r: 210, label: "Book idea", a: 140 },
  { cls: "orbit-c", r: 270, label: "Trip plan", a: 250 },
  { cls: "orbit-a", r: 150, label: "Passwords hint", a: 200 },
  { cls: "orbit-b", r: 210, label: "Recipe", a: 300 },
];

export function OrbitHero() {
  return (
    <svg viewBox="-300 -300 600 600" className="orbit-scroll-scene mx-auto w-full max-w-[560px]" role="img" aria-label="Memories orbiting around a central core">
      <defs>
        <radialGradient id="core"><stop offset="0" stopColor="#c4b5fd" /><stop offset="0.5" stopColor="#8b5cf6" /><stop offset="1" stopColor="#3b82f6" stopOpacity="0.2" /></radialGradient>
      </defs>
      {[150, 210, 270].map((r) => (<circle key={r} r={r} fill="none" stroke="rgba(255,255,255,0.1)" />))}
      <circle r="46" fill="url(#core)" />
      {nodes.map((n, i) => (
        <g key={i} className={n.cls}>
          <g transform={`rotate(${n.a}) translate(${n.r} 0)`}>
            <circle r="6" fill="#60a5fa" />
            <text x="12" y="4" fontSize="13" fill="#d4d4e8" transform={`rotate(${-n.a})`}>{n.label}</text>
          </g>
        </g>
      ))}
    </svg>
  );
}
