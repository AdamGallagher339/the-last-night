import './art.css';
import { Cobbles } from './Cobbles';
import { FogBank } from './Fog';
import { LampPost, LampReflection } from './LampPost';
import { Rain } from './Rain';
import { SteamGrate } from './StreetSet';

/**
 * Behind the lobby: the rainy street outside a speakeasy, a glowing sign over a steel door with a peephole slot,
 * a street lamp, steam from a grate and wet cobbles holding the reflections. Sits behind the lobby content.
 */
export function LobbyBackdrop() {
  return (
    <div className="tv-art absolute inset-0 -z-10 overflow-hidden" data-art="lobby" data-testid="lobby-backdrop" style={{ background: 'linear-gradient(#07070c, #14100f 60%, #1e140e)' }} aria-hidden>
      <div className="art-cam art-push absolute inset-0">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="lb-brick" width="60" height="30" patternUnits="userSpaceOnUse">
              <rect width="60" height="30" fill="#0e0907" />
              {[[2, 2, '#3a261c'], [32, 2, '#2f1f18'], [-13, 17, '#33211a'], [17, 17, '#40281d'], [47, 17, '#2d1c16']].map(([x, y, c]) => (
                <rect key={`${x}${y}`} x={x as number} y={y as number} width="26" height="11" fill={c as string} />
              ))}
            </pattern>
            <radialGradient id="lb-sign">
              <stop offset="0" stopColor="#ff6a4a" stopOpacity="0.6" />
              <stop offset="1" stopColor="#ff6a4a" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="lb-floor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ff6a4a" stopOpacity="0.3" />
              <stop offset="1" stopColor="#ff6a4a" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect y="0" width="1600" height="700" fill="url(#lb-brick)" />
          <rect y="0" width="1600" height="700" fill="#000" opacity="0.5" />
          <g transform="translate(260 300) scale(0.8)">
          {/* door recess */}
          <path d="M1010 700V300Q1010 210 1100 210Q1190 210 1190 300V700Z" fill="#060403" stroke="#2a1d14" strokeWidth="14" />
          <path d="M1030 700V310Q1030 232 1100 232Q1170 232 1170 310V700Z" fill="#1a1412" />
          <rect x="1068" y="320" width="64" height="24" fill="#f0b45a" className="art-sign" />
          <path d="M1100 232V700M1034 440H1166" stroke="#050403" strokeWidth="5" />
          <circle cx="1140" cy="520" r="9" fill="#b89b5e" />
          <path d="M960 700H1240V740H960Z M980 740H1220V776H980Z" fill="#2a2420" />
          {/* sign above the door */}
          <circle cx="1100" cy="150" r="190" fill="url(#lb-sign)" className="art-sign" />
          <rect x="930" y="98" width="340" height="86" rx="10" fill="#0a0605" stroke="#ff6a4a" strokeWidth="4" className="art-sign" />
          <text x="1100" y="156" textAnchor="middle" fontFamily="Limelight, serif" fontSize="48" fill="#ffb09a" letterSpacing="4" className="art-sign">SPEAKEASY</text>
          <path d="M1100 60V98" stroke="#050403" strokeWidth="6" />
          </g>
          {/* wet street */}
          <rect y="700" width="1600" height="200" fill="#0b0807" />
          <path d="M930 720H1280L1380 900H830Z" fill="url(#lb-floor)" className="art-sign" />
          <ellipse cx="400" cy="800" rx="170" ry="16" fill="#8a7a66" opacity="0.14" />
        </svg>
        <Cobbles className="inset-x-0 bottom-0 h-[22%]" />
        <LampReflection x={22} y={86} />
        <LampPost x={22} h={72} bottom={7} />
        <SteamGrate x={42} bottom={2} />
        <FogBank y={90} height={26} opacity={0.35} color="190, 195, 210" />
      </div>
      <Rain />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 40% 50%, rgba(6, 5, 5, 0.6), rgba(6, 5, 5, 0.4) 70%, rgba(6, 5, 5, 0.6))' }} />
      <div className="art-vignette" />
    </div>
  );
}
