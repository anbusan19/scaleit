import './scenes.css';
import { rng } from './rng';

const STARS = (() => {
  const r = rng(5);
  return Array.from({ length: 90 }, () => ({
    x: r() * 100,
    y: r() * 100,
    size: r() < 0.12 ? 3 : r() < 0.4 ? 2 : 1.5,
    dur: 2.5 + r() * 4,
    delay: -r() * 6,
  }));
})();

const RINGS = [
  { rx: 140, ry: 30, w: 10, color: '#f5bea8', dur: 9, len: 636 },
  { rx: 108, ry: 22, w: 6, color: '#f4e4a6', dur: 6.5, len: 490 },
  { rx: 78, ry: 15, w: 4, color: '#efc5d2', dur: 4.5, len: 352 },
] as const;

/** One accretion ring: a solid band with a bright spot circling it. */
function Ring({ r, clip }: { r: (typeof RINGS)[number]; clip?: string }) {
  return (
    <g clipPath={clip}>
      <ellipse
        cx={150}
        cy={150}
        rx={r.rx}
        ry={r.ry}
        fill="none"
        stroke={r.color}
        strokeWidth={r.w}
      />
      <ellipse
        className="bh-flow"
        style={{ ['--dur' as string]: `${r.dur}s`, ['--len' as string]: r.len }}
        cx={150}
        cy={150}
        rx={r.rx}
        ry={r.ry}
        fill="none"
        stroke="#fffaf0"
        strokeWidth={Math.max(2, r.w - 3)}
        strokeLinecap="round"
        strokeDasharray={`34 ${r.len}`}
      />
    </g>
  );
}

function BlackHole() {
  return (
    <svg viewBox="0 0 300 300" width="100%" aria-hidden="true">
      <defs>
        <clipPath id="bh-front">
          <rect x={0} y={150} width={300} height={150} />
        </clipPath>
        <clipPath id="bh-top">
          <rect x={0} y={0} width={300} height={150} />
        </clipPath>
      </defs>
      <g transform="rotate(-14 150 150)">
        {RINGS.map((r) => (
          <Ring key={r.rx} r={r} />
        ))}
      </g>
      {/* the hole */}
      <circle cx={150} cy={150} r={50} fill="#000000" />
      {/* light bent over the top and under the bottom */}
      <circle
        cx={150}
        cy={150}
        r={64}
        fill="none"
        stroke="#f5bea8"
        strokeWidth={5}
        clipPath="url(#bh-top)"
        opacity={0.9}
      />
      <circle
        cx={150}
        cy={150}
        r={64}
        fill="none"
        stroke="#f5bea8"
        strokeWidth={3}
        clipPath="url(#bh-front)"
        opacity={0.6}
      />
      {/* near side of the disk, passing in front of the hole */}
      <g transform="rotate(-14 150 150)">
        {RINGS.slice(0, 2).map((r) => (
          <Ring key={r.rx} r={r} clip="url(#bh-front)" />
        ))}
      </g>
      <circle
        cx={150}
        cy={150}
        r={52}
        fill="none"
        stroke="#f4e4a6"
        strokeWidth={2.5}
        opacity={0.85}
      />
    </svg>
  );
}

function Earth() {
  const land = (
    <>
      <path
        d="M40 130 C 60 100 110 96 130 126 C 150 150 120 190 84 184 C 50 178 28 156 40 130Z"
        fill="#5fa06b"
      />
      <path
        d="M190 70 C 214 52 262 58 270 92 C 276 122 240 140 214 130 C 190 120 176 90 190 70Z"
        fill="#5fa06b"
      />
      <path
        d="M170 220 C 196 200 244 206 252 238 C 258 270 220 296 190 282 C 166 270 154 240 170 220Z"
        fill="#5fa06b"
      />
      <path
        d="M300 150 C 320 140 352 150 356 176 C 358 198 330 208 312 198 C 296 188 290 164 300 150Z"
        fill="#5fa06b"
      />
    </>
  );
  return (
    <svg viewBox="0 0 400 400" width="100%" aria-hidden="true">
      <defs>
        <clipPath id="earth-clip">
          <circle cx={200} cy={200} r={186} />
        </clipPath>
      </defs>
      <circle cx={200} cy={200} r={196} fill="#8db8f0" opacity={0.45} />
      <circle cx={200} cy={200} r={186} fill="#3e6fb5" />
      <g clipPath="url(#earth-clip)">
        <g className="earth-land">
          {land}
          <g transform="translate(400 0)">{land}</g>
        </g>
        {/* night side */}
        <path
          d="M200 14 A186 186 0 0 1 200 386 A120 186 0 0 0 200 14Z"
          fill="#0b1230"
          opacity={0.42}
        />
      </g>
    </svg>
  );
}

function Moon() {
  return (
    <svg viewBox="0 0 100 100" width="100%" aria-hidden="true">
      <circle cx={50} cy={50} r={44} fill="#cfd1d8" />
      <circle cx={34} cy={38} r={9} fill="#b3b6bf" />
      <circle cx={64} cy={58} r={12} fill="#b3b6bf" />
      <circle cx={46} cy={70} r={5} fill="#b3b6bf" />
      <circle cx={68} cy={30} r={4} fill="#b3b6bf" />
    </svg>
  );
}

function Shuttle() {
  return (
    <svg viewBox="0 0 150 56" width="100%" aria-hidden="true">
      <g className="flame">
        <path d="M30 24 L4 28 L30 32Z" fill="#f5bea8" />
        <path d="M30 26 L14 28 L30 30Z" fill="#f4e4a6" />
      </g>
      {/* tail fin */}
      <path d="M44 22 L56 4 L66 4 L62 22Z" fill="#e9e9ee" />
      {/* wing */}
      <path d="M62 30 L104 46 L112 46 L104 30Z" fill="#cfd1d8" />
      {/* body */}
      <path
        d="M30 20 H112 C130 20 144 26 148 28 C144 30 130 36 112 36 H30Z"
        fill="#f4f4f6"
      />
      <path
        d="M118 22 C128 22 138 25 144 28 H118Z"
        fill="#292d32"
        opacity={0.8}
      />
      <rect x={30} y={34} width={82} height={3} fill="#292d32" opacity={0.7} />
      <rect x={30} y={20} width={20} height={16} fill="#e9e9ee" />
    </svg>
  );
}

/** Night: stars, a black hole, the Earth with its moon, and a shuttle passing by. */
export function SpaceScene() {
  return (
    <div className="scene scene-space" aria-hidden="true">
      {STARS.map((s, i) => (
        <span
          key={i}
          className="star"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.size,
            height: s.size,
            ['--dur' as string]: `${s.dur.toFixed(1)}s`,
            ['--delay' as string]: `${s.delay.toFixed(1)}s`,
          }}
        />
      ))}

      <div
        className="abs"
        style={{ top: '4%', left: '2%', width: 'clamp(150px, 34vmin, 420px)' }}
      >
        <BlackHole />
      </div>

      <div
        className="abs"
        style={{ top: '13%', right: '9%', width: 'clamp(40px, 9vmin, 104px)' }}
      >
        <div className="moon">
          <Moon />
        </div>
      </div>

      <div
        className="abs"
        style={{
          right: '-12%',
          bottom: 'calc(-0.4 * clamp(240px, 70vmin, 760px))',
          width: 'clamp(240px, 70vmin, 760px)',
        }}
      >
        <Earth />
      </div>

      <div className="shuttle" style={{ width: 'clamp(70px, 12vmin, 150px)' }}>
        <Shuttle />
      </div>
    </div>
  );
}
