interface BotanicalVisualProps {
  botanicalKey?: string;
  title: string;
}

export function BotanicalVisual({ botanicalKey, title }: BotanicalVisualProps) {
  const isSaffron = botanicalKey === 'saffron';
  const accentColor = isSaffron ? '#A63A2B' : '#2D5941';
  const secondaryColor = isSaffron ? '#D68A28' : '#7BA083';
  const bgClass = isSaffron ? 'bg-[#F6EFE6]' : 'bg-[#EEF2EC]';

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center p-6 ${bgClass} text-center select-none`}
      aria-label={title}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-24 h-24 mb-2"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="60" cy="60" r="52" stroke={secondaryColor} strokeWidth="1.2" strokeDasharray="4 4" />
        <path
          d="M60 95V34"
          stroke={accentColor}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M60 72C44 68 35 55 37 41C50 43 58 55 60 72Z"
          fill={secondaryColor}
          fillOpacity="0.28"
          stroke={accentColor}
          strokeWidth="1.6"
        />
        <path
          d="M60 58C76 54 85 41 83 27C70 29 62 41 60 58Z"
          fill={secondaryColor}
          fillOpacity="0.4"
          stroke={accentColor}
          strokeWidth="1.6"
        />
        <circle cx="60" cy="27" r="6" fill={accentColor} fillOpacity="0.85" />
      </svg>
      <span className="text-xs font-medium text-[#5A4E44] line-clamp-1">{title}</span>
    </div>
  );
}
