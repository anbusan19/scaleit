import './scenes.css';
import { rng } from './rng';

const BLOOMS = ['#f5bea8', '#efc5d2', '#f4e4a6', '#d5c5ec', '#ffffff'];

type FlowerSpec = {
  x: number;
  y: number;
  scale: number;
  stem: number;
  petal: string;
  delay: number;
  sway: number;
};

const FLOWERS: FlowerSpec[] = (() => {
  const r = rng(11);
  return Array.from({ length: 38 }, () => {
    const y = 300 + r() * 52; // nearer the bottom = bigger
    return {
      x: 24 + r() * 1552,
      y,
      scale: 0.7 + ((y - 300) / 52) * 0.7,
      stem: 22 + r() * 22,
      petal: BLOOMS[Math.floor(r() * BLOOMS.length)] as string,
      delay: -r() * 4,
      sway: 3 + r() * 2.5,
    };
  }).sort((a, b) => a.y - b.y);
})();

function Flower({ f }: { f: FlowerSpec }) {
  const R = 5.5;
  return (
    <g
      transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${f.scale.toFixed(2)})`}
    >
      <g
        className="flower"
        style={{
          ['--delay' as string]: `${f.delay.toFixed(2)}s`,
          ['--sway' as string]: `${f.sway.toFixed(2)}s`,
        }}
      >
        <line
          x1={0}
          y1={0}
          x2={0}
          y2={-f.stem}
          stroke="#4f8a4b"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <ellipse
          cx={5}
          cy={-f.stem * 0.45}
          rx={6}
          ry={2.6}
          fill="#4f8a4b"
          transform={`rotate(-30 5 ${-f.stem * 0.45})`}
        />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle
            key={a}
            cx={Math.cos((a * Math.PI) / 180) * R}
            cy={-f.stem + Math.sin((a * Math.PI) / 180) * R}
            r={R * 0.85}
            fill={f.petal}
          />
        ))}
        <circle
          cx={0}
          cy={-f.stem}
          r={3.2}
          fill={f.petal === '#f4e4a6' ? '#f5bea8' : '#f4e4a6'}
        />
      </g>
    </g>
  );
}

const CLOUDS = [
  {
    top: '9%',
    w: 'clamp(130px, 22vw, 300px)',
    dur: '110s',
    delay: '-20s',
    rest: '14vw',
  },
  {
    top: '22%',
    w: 'clamp(90px, 14vw, 200px)',
    dur: '85s',
    delay: '-62s',
    rest: '66vw',
  },
  {
    top: '14%',
    w: 'clamp(110px, 18vw, 250px)',
    dur: '130s',
    delay: '-95s',
    rest: '40vw',
  },
  {
    top: '34%',
    w: 'clamp(80px, 12vw, 170px)',
    dur: '100s',
    delay: '-8s',
    rest: '84vw',
  },
] as const;

function Cloud() {
  return (
    <svg viewBox="0 0 200 80" width="100%" aria-hidden="true">
      <g fill="#ffffff">
        <circle cx={58} cy={50} r={26} />
        <circle cx={100} cy={36} r={34} />
        <circle cx={146} cy={48} r={28} />
        <rect x={36} y={48} width={136} height={30} rx={15} />
      </g>
    </svg>
  );
}

/** Daytime: blue sky, drifting clouds, green plains with a few flowers. */
export function SkyScene() {
  return (
    <div className="scene scene-sky" aria-hidden="true">
      <div className="sky-band" style={{ top: '34%', background: '#b4dbf6' }} />
      <div className="sky-band" style={{ top: '54%', background: '#cde9fa' }} />

      <svg
        className="abs"
        style={{ top: '9%', left: '9%', width: 'clamp(54px, 10vmin, 110px)' }}
        viewBox="0 0 100 100"
      >
        <circle className="sun-disc" cx={50} cy={50} r={36} fill="#f8e7a0" />
      </svg>

      {CLOUDS.map((c, i) => (
        <div
          key={i}
          className="cloud"
          style={{
            top: c.top,
            width: c.w,
            ['--dur' as string]: c.dur,
            ['--delay' as string]: c.delay,
            ['--rest' as string]: c.rest,
          }}
        >
          <Cloud />
        </div>
      ))}

      <svg
        className="meadow"
        viewBox="0 0 1600 360"
        preserveAspectRatio="xMidYMax slice"
      >
        <path
          d="M0 210 C 220 150 430 168 650 208 S 1060 246 1310 186 S 1520 168 1600 196 V360 H0Z"
          fill="#a8d59a"
        />
        <path
          d="M0 262 C 260 208 540 232 820 258 S 1260 280 1600 232 V360 H0Z"
          fill="#86c07a"
        />
        <path
          d="M0 304 C 300 282 640 296 960 300 S 1400 292 1600 288 V360 H0Z"
          fill="#69ab62"
        />
        {FLOWERS.map((f, i) => (
          <Flower key={i} f={f} />
        ))}
      </svg>
    </div>
  );
}
