export default function ArchBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div className="absolute -top-44 right-[-8%] h-[520px] w-[720px] rounded-full bg-[#1793d1]/14 blur-[130px]" />
      <div className="absolute bottom-[-18%] left-[-10%] h-[460px] w-[580px] rounded-full bg-[#1793d1]/9 blur-[130px]" />
      <div className="arch-grid absolute inset-0" />
      <svg
        viewBox="0 0 1440 720"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-[56vh] w-full opacity-[0.06]"
      >
        <path
          d="M1080 60 C1030 205 968 330 855 545 C938 488 1006 468 1080 468 C1154 468 1222 488 1305 545 C1192 330 1130 205 1080 60 Z"
          fill="#1793d1"
        />
        <line
          x1="0"
          y1="545"
          x2="1440"
          y2="545"
          stroke="#1793d1"
          strokeWidth="1"
          opacity="0.45"
        />
      </svg>
    </div>
  );
}
