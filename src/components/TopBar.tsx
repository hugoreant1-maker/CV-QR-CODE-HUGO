interface TopBarProps {
  onResetSession: () => void;
}

export function TopBar({ onResetSession }: TopBarProps) {
  return (
    <header className="border-b border-[#E5DEC9] bg-[#FAF7F2]/95">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-6 py-5">
        <a
          href="#assistant"
          className="font-editorial text-2xl font-medium tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
        >
          Wonny
        </a>

        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-8 text-sm text-[#6B655B]"
        >
          <a
            href="#assistant"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Assistant
          </a>
          <a
            href="#synthese"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Synthèse vocale
          </a>
          <a
            href="#profil"
            className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
          >
            Profil de Won
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onResetSession}
            className="rounded-md border border-[#D4CCB8] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
          >
            Nouvelle session
          </button>
        </div>
      </div>
    </header>
  );
}
