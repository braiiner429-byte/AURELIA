import type { InvitationMotionPreset } from './motionPreset';

interface PetalLayerProps {
  petals: InvitationMotionPreset['petals'];
  plane: 'back' | 'front';
}

export function PetalLayer({ petals, plane }: PetalLayerProps) {
  return (
    <svg
      className={`motion-petal-plane motion-petal-${plane}`}
      data-motion-layer={plane === 'back' ? 'posterior' : 'delantero'}
      viewBox="0 0 400 760"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {petals.flights.map((flight, index) => (
        <g
          key={flight.path}
          data-petal-back={plane === 'back' ? index : undefined}
          data-petal-front={plane === 'front' ? index : undefined}
          className="motion-petal"
          fill={petals.color}
        >
          <path d="M-9 0C-5-8 4-9 11-1C6 4-2 8-9 0Z" />
          <path d="M-8 0C-1-1 4-4 11-1C5 2-3 5-8 0Z" fill="#AB6E4A" fillOpacity=".7" />
        </g>
      ))}
    </svg>
  );
}

function Branch({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <g data-frame-leaves="">
        <path d="M0 73C16 53 16 26 44 0M12 55C0 53-7 45-9 34C2 37 10 43 12 55ZM20 38C27 26 37 24 49 25C43 35 34 39 20 38ZM29 20C21 12 23 3 29-4C35 4 35 12 29 20ZM6 65C15 56 24 58 34 61C24 68 15 68 6 65Z" />
      </g>
    </g>
  );
}

export function LivingFrame() {
  return (
    <svg className="motion-frame" data-motion-layer="marco" viewBox="0 0 320 400" preserveAspectRatio="none" aria-hidden="true">
      <path d="M15 392V143C15 61 79 8 160 8S305 61 305 143V392Z" />
      <path data-frame-highlight="" d="M15 392V143C15 61 79 8 160 8S305 61 305 143V392Z" />
      <Branch transform="translate(20 298)" />
      <Branch transform="translate(300 298) scale(-1 1)" />
    </svg>
  );
}
