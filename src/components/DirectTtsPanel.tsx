import { useState, type FormEvent } from "react";
import { Download, Loader2, Square, Volume2 } from "lucide-react";
import type { VoiceOptionId } from "../data/wonProfile";

interface DirectTtsPanelProps {
  voice: VoiceOptionId;
  isPlaying: boolean;
  onSpeakText: (text: string) => Promise<string | null>;
  onStopAudio: () => void;
}

const DEFAULT_SAMPLE =
  "Bonjour, je suis Wonny, l'assistant vocal de Hugo Réant. Comment puis-je vous accompagner aujourd'hui dans vos projets RH, finance ou de développement commercial ?";

export function DirectTtsPanel({
  voice,
  isPlaying,
  onSpeakText,
  onStopAudio,
}: DirectTtsPanelProps) {
  const [text, setText] = useState(DEFAULT_SAMPLE);
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastAudioUrl, setLastAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned || isGenerating) return;

    setError(null);
    setIsGenerating(true);
    try {
      const url = await onSpeakText(cleaned);
      if (url) {
        setLastAudioUrl(url);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de générer la synthèse vocale."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <section id="synthese" className="border-t border-[#E5DEC9] bg-[#F6F2EA] py-16">
      <div className="mx-auto max-w-5xl px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs tracking-[0.14em] uppercase text-[#6B655B]">
              Studio vocal · Voix masculine française
            </p>
            <h2 className="mt-2 font-editorial text-3xl font-medium tracking-tight text-[#1C1917]">
              Synthèse vocale directe
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#4A453E]">
              Faites lire n’importe quel texte français par Wonny avec sa voix
              masculine professionnelle ({voice === "Charon" ? "registre posé" : "registre chaleureux"}).
              Idéal pour préparer une note vocale, un discours ou une annonce client.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-7">
            <label htmlFor="tts-direct-input" className="sr-only">
              Texte français à lire à voix haute
            </label>
            <textarea
              id="tts-direct-input"
              rows={4}
              maxLength={2500}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Saisissez votre texte en français..."
              className="w-full rounded-lg border border-[#DCD4C0] bg-[#FAF7F2] px-4 py-3 text-[15px] leading-relaxed text-[#1C1917] placeholder:text-[#8E877B] focus:border-[#1E3A5F] focus:outline-none"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs tabular-nums text-[#6B655B]">
                {text.length} / 2500 caractères
              </span>

              <div className="flex flex-wrap items-center gap-3">
                {lastAudioUrl && (
                  <a
                    href={lastAudioUrl}
                    download="wonny-synthese.wav"
                    className="inline-flex items-center gap-2 rounded-md border border-[#D4CCB8] bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Télécharger WAV
                  </a>
                )}

                {isPlaying && (
                  <button
                    type="button"
                    onClick={onStopAudio}
                    className="inline-flex items-center gap-2 rounded-md border border-[#D4CCB8] bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Arrêter
                  </button>
                )}

                <button
                  type="submit"
                  disabled={isGenerating || !text.trim()}
                  className="inline-flex items-center gap-2 rounded-md bg-[#1C1917] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#332E2A] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Synthèse en cours...
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      Lire avec Wonny
                    </>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-3 text-xs text-[#9A3412]">
                {error}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
