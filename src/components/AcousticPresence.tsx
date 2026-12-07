interface AcousticPresenceProps {
  state: "idle" | "listening" | "thinking" | "speaking";
  audioLevel: number;
}

export function AcousticPresence({ state, audioLevel }: AcousticPresenceProps) {
  const normalizedLevel = Math.min(1, Math.max(0, audioLevel));
  const outerScale =
    state === "listening"
      ? 1 + normalizedLevel * 0.24
      : state === "speaking"
      ? 1.08
      : state === "thinking"
      ? 1.03
      : 1;

  const middleScale =
    state === "listening"
      ? 1 + normalizedLevel * 0.14
      : state === "speaking"
      ? 1.04
      : 1;

  const statusText =
    state === "listening"
      ? "Écoute en cours"
      : state === "thinking"
      ? "Wonny prépare sa réponse"
      : state === "speaking"
      ? "Wonny vous répond"
      : "Prêt à vous écouter";

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      <div className="relative flex h-28 w-28 items-center justify-center">
        <div
          className="absolute inset-0 rounded-full border border-[#D8CFBE] transition-transform duration-150 ease-out"
          style={{ transform: `scale(${outerScale})` }}
        />
        <div
          className={`absolute inset-3 rounded-full border transition-transform duration-200 ease-out ${
            state === "speaking" || state === "listening"
              ? "border-[#1E3A5F]/45"
              : "border-[#DDD5C5]"
          }`}
          style={{ transform: `scale(${middleScale})` }}
        />
        <div
          className={`relative flex h-14 w-14 items-center justify-center rounded-full border transition-colors duration-200 ${
            state === "listening"
              ? "border-[#1E3A5F] bg-[#1E3A5F] text-[#FAF7F2]"
              : state === "speaking"
              ? "border-[#1C1917] bg-[#1C1917] text-[#FAF7F2]"
              : "border-[#CFC5B2] bg-[#F3EFE6] text-[#1C1917]"
          }`}
        >
          <span className="font-editorial text-xl font-medium tracking-tight">W</span>
        </div>
      </div>

      <p className="text-xs tracking-[0.14em] uppercase text-[#6B655B]">
        {statusText}
      </p>
    </div>
  );
}
