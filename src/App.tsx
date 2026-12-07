import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, Loader2, Mic, Square, Volume2, VolumeX } from "lucide-react";
import { AcousticPresence } from "./components/AcousticPresence";
import { DirectTtsPanel } from "./components/DirectTtsPanel";
import { TopBar } from "./components/TopBar";
import { WonProfileSection } from "./components/WonProfileSection";
import {
  SUGGESTED_PROMPTS,
  VOICE_OPTIONS,
  type VoiceOptionId,
} from "./data/wonProfile";

interface DialogueMessage {
  id: string;
  role: "user" | "model";
  text: string;
  audioUrl?: string;
  audioVoice?: VoiceOptionId;
}

const INITIAL_GREETING: DialogueMessage = {
  id: "greeting-1",
  role: "model",
  text: "Bonjour. Je suis Wonny, l’assistant vocal de Won. Je peux vous présenter le parcours de Hugo Réant, ses expertises en conseil RH et finance chez Althéa, ou vous accompagner dans la préparation d’un échange professionnel. Comment puis-je vous aider ?",
};

function base64ToWavObjectUrl(base64: string, mimeType = "audio/wav"): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Erreur de lecture audio."));
    reader.readAsDataURL(blob);
  });
}

export default function App() {
  const [messages, setMessages] = useState<DialogueMessage[]>([INITIAL_GREETING]);
  const [inputValue, setInputValue] = useState("");
  const [voice, setVoice] = useState<VoiceOptionId>("Charon");
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const createdUrlsRef = useRef<string[]>([]);
  const voiceRef = useRef<VoiceOptionId>(voice);

  useEffect(() => {
    voiceRef.current = voice;
  }, [voice]);

  const stopPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingId(null);
  }, []);

  const cleanupRecordingResources = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
      cleanupRecordingResources();
      createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [stopPlayback, cleanupRecordingResources]);

  const playUrl = useCallback(
    async (url: string, targetId: string) => {
      stopPlayback();
      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingId(targetId);

      audio.onended = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setPlayingId(null);
        }
      };

      audio.onerror = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setPlayingId(null);
          setErrorMessage("La lecture audio a échoué.");
        }
      };

      try {
        await audio.play();
      } catch {
        audioRef.current = null;
        setPlayingId(null);
        setErrorMessage(
          "Lecture automatique bloquée par le navigateur. Cliquez sur Écouter pour lancer la voix."
        );
      }
    },
    [stopPlayback]
  );

  const synthesizeAndPlay = useCallback(
    async (text: string, targetId: string): Promise<string | null> => {
      setLoadingAudioId(targetId);
      setErrorMessage(null);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            voice: voiceRef.current,
          }),
        });
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };

        if (!res.ok || !data.audioBase64) {
          throw new Error(data.error || "Erreur lors de la synthèse vocale.");
        }

        const wavUrl = base64ToWavObjectUrl(data.audioBase64, data.mimeType || "audio/wav");
        createdUrlsRef.current.push(wavUrl);

        setMessages((prev) =>
          prev.map((m) =>
            m.id === targetId
              ? { ...m, audioUrl: wavUrl, audioVoice: voiceRef.current }
              : m
          )
        );

        await playUrl(wavUrl, targetId);
        return wavUrl;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Erreur lors de la synthèse vocale.";
        setErrorMessage(msg);
        return null;
      } finally {
        setLoadingAudioId(null);
      }
    },
    [playUrl]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || isProcessing) return;

      setErrorMessage(null);
      stopPlayback();

      const userMessage: DialogueMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        text,
      };

      const historySnapshot = messages.slice(-14).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setMessages((prev) => [...prev, userMessage]);
      setInputValue("");
      setIsProcessing(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: historySnapshot,
          }),
        });

        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok || !data.reply) {
          throw new Error(data.error || "Wonny n'a pas pu répondre.");
        }

        const replyMessage: DialogueMessage = {
          id: `model-${Date.now()}`,
          role: "model",
          text: data.reply,
        };

        setMessages((prev) => [...prev, replyMessage]);
        setIsProcessing(false);

        if (autoSpeak) {
          await synthesizeAndPlay(data.reply, replyMessage.id);
        }
      } catch (err) {
        setIsProcessing(false);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Une erreur est survenue lors de l'échange avec Wonny."
        );
      }
    },
    [autoSpeak, isProcessing, messages, stopPlayback, synthesizeAndPlay]
  );

  const handleToggleMessageAudio = useCallback(
    async (msg: DialogueMessage) => {
      if (playingId === msg.id) {
        stopPlayback();
        return;
      }
      if (msg.audioUrl && msg.audioVoice === voice) {
        await playUrl(msg.audioUrl, msg.id);
        return;
      }
      await synthesizeAndPlay(msg.text, msg.id);
    },
    [playUrl, playingId, stopPlayback, synthesizeAndPlay, voice]
  );

  const startRecording = useCallback(async () => {
    if (isRecording || isProcessing) return;
    setErrorMessage(null);
    stopPlayback();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage("Votre navigateur ne prend pas en charge l'enregistrement vocal.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateMeter = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length / 255;
        setAudioLevel(Math.min(1, avg * 2.4));
        rafRef.current = requestAnimationFrame(updateMeter);
      };
      updateMeter();

      const preferredTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ];
      const mimeType =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const recordedType = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: recordedType });
        chunksRef.current = [];
        cleanupRecordingResources();

        if (blob.size < 400) {
          setErrorMessage("Aucun son n'a été capté. Veuillez réessayer.");
          return;
        }

        setIsProcessing(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const transcribeRes = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64,
              mimeType: recordedType.split(";")[0],
            }),
          });
          const transcribeData = (await transcribeRes.json()) as {
            transcript?: string;
            error?: string;
          };

          if (!transcribeRes.ok) {
            throw new Error(
              transcribeData.error || "La transcription vocale a échoué."
            );
          }

          const transcript = (transcribeData.transcript ?? "").trim();
          if (!transcript) {
            setIsProcessing(false);
            setErrorMessage("Je n'ai pas saisi votre demande. Pouvez-vous répéter ?");
            return;
          }

          setIsProcessing(false);
          await sendMessage(transcript);
        } catch (err) {
          setIsProcessing(false);
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Impossible de transcrire votre message vocal."
          );
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      cleanupRecordingResources();
      setIsRecording(false);
      setErrorMessage(
        "L'accès au microphone a été refusé. Vous pouvez autoriser le micro ou écrire ci-dessous."
      );
    }
  }, [cleanupRecordingResources, isProcessing, isRecording, sendMessage, stopPlayback]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  function handleResetSession() {
    stopPlayback();
    if (isRecording) {
      stopRecording();
    }
    setMessages([INITIAL_GREETING]);
    setInputValue("");
    setErrorMessage(null);
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(inputValue);
  }

  const presenceState: "idle" | "listening" | "thinking" | "speaking" = isRecording
    ? "listening"
    : isProcessing || loadingAudioId !== null
    ? "thinking"
    : playingId !== null
    ? "speaking"
    : "idle";

  const showSuggestions = messages.length === 1;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917] flex flex-col">
      <TopBar onResetSession={handleResetSession} />

      <main className="flex-1">
        <section id="assistant" className="mx-auto max-w-4xl px-6 pt-12 pb-16">
          <div className="text-center">
            <p className="text-xs tracking-[0.16em] uppercase text-[#6B655B]">
              Assistant vocal de Won · Français · Voix masculine
            </p>
            <h1 className="mt-3 font-editorial text-4xl sm:text-5xl font-medium tracking-tight text-[#1C1917] text-balance">
              Bonjour, je suis Wonny.
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-[#4A453E]">
              Posez votre question à l’oral ou par écrit. Je vous réponds en
              français avec une voix masculine posée et professionnelle.
            </p>
          </div>

          <div className="mt-10 flex flex-col items-center gap-6">
            <AcousticPresence state={presenceState} audioLevel={audioLevel} />

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isProcessing}
                className={`inline-flex items-center gap-2.5 rounded-md px-5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] ${
                  isRecording
                    ? "bg-[#1E3A5F] text-[#FAF7F2] hover:bg-[#162C49]"
                    : "bg-[#1C1917] text-[#FAF7F2] hover:bg-[#332E2A]"
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    Terminer la prise de parole
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    Parler à Wonny
                  </>
                )}
              </button>

              {playingId !== null && (
                <button
                  type="button"
                  onClick={stopPlayback}
                  className="inline-flex items-center gap-2 rounded-md border border-[#D4CCB8] bg-[#FAF7F2] px-4 py-2.5 text-sm font-medium text-[#1C1917] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5" />
                  Couper la voix
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
              <div
                role="group"
                aria-label="Timbre de voix masculine"
                className="inline-flex items-center gap-1 rounded-md border border-[#E5DEC9] bg-[#F3EFE6] p-1"
              >
                {VOICE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setVoice(opt.id)}
                    title={opt.descriptor}
                    className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      voice === opt.id
                        ? "bg-[#FAF7F2] text-[#1C1917] shadow-xs"
                        : "text-[#6B655B] hover:text-[#1C1917]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setAutoSpeak((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5DEC9] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#4A453E] hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {autoSpeak ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-[#1E3A5F]" />
                    Réponse vocale automatique
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-[#6B655B]" />
                    Mode texte seul
                  </>
                )}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mx-auto mt-6 max-w-2xl rounded-md border border-[#E2C9B8] bg-[#F8EFEA] px-4 py-3 text-center text-xs text-[#8A3B1E]"
            >
              {errorMessage}
            </div>
          )}

          <div className="mx-auto mt-12 max-w-2xl border-t border-[#E5DEC9]">
            <div className="divide-y divide-[#E5DEC9]">
              {messages.map((msg) => {
                const isMsgPlaying = playingId === msg.id;
                const isMsgLoadingAudio = loadingAudioId === msg.id;

                return (
                  <article key={msg.id} className="py-6">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#6B655B]">
                        {msg.role === "user" ? "Vous" : "Wonny"}
                      </span>

                      {msg.role === "model" && (
                        <button
                          type="button"
                          onClick={() => void handleToggleMessageAudio(msg)}
                          disabled={isMsgLoadingAudio}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] hover:text-[#1C1917] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isMsgLoadingAudio ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Préparation audio...
                            </>
                          ) : isMsgPlaying ? (
                            <>
                              <Square className="h-3 w-3 fill-current" />
                              Arrêter
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3.5 w-3.5" />
                              Écouter
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <p
                      className={`mt-2.5 text-[15px] leading-[1.7] ${
                        msg.role === "user"
                          ? "font-medium text-[#1C1917]"
                          : "text-[#2E2A25]"
                      }`}
                    >
                      {msg.text}
                    </p>
                  </article>
                );
              })}

              {isProcessing && (
                <div className="py-6">
                  <span className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#6B655B]">
                    Wonny
                  </span>
                  <p className="mt-2.5 inline-flex items-center gap-2 text-sm text-[#6B655B]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Rédaction de la réponse en cours...
                  </p>
                </div>
              )}
            </div>

            {showSuggestions && (
              <div className="border-t border-[#E5DEC9] pt-6 pb-2">
                <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-[#6B655B]">
                  Suggestions d’échange
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isProcessing}
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-md border border-[#E5DEC9] bg-[#F5F1E8] px-3.5 py-2.5 text-left text-xs leading-snug text-[#2E2A25] hover:border-[#CFC5B2] hover:bg-[#EFEAE0] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={handleFormSubmit}
              className="mt-6 flex items-center gap-2 rounded-lg border border-[#DCD4C0] bg-[#FAF7F2] p-1.5 focus-within:border-[#1E3A5F]"
            >
              <label htmlFor="wonny-message-input" className="sr-only">
                Écrire un message à Wonny en français
              </label>
              <input
                id="wonny-message-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Écrivez votre message en français..."
                disabled={isProcessing}
                className="flex-1 bg-transparent px-3 py-2 text-[15px] text-[#1C1917] placeholder:text-[#8E877B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isProcessing || !inputValue.trim()}
                aria-label="Envoyer le message"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-[#1C1917] text-[#FAF7F2] hover:bg-[#332E2A] disabled:opacity-40 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowUp className="h-4 w-4" />
                )}
              </button>
            </form>
          </div>
        </section>

        <DirectTtsPanel
          voice={voice}
          isPlaying={playingId === "direct-tts"}
          onSpeakText={(text) => synthesizeAndPlay(text, "direct-tts")}
          onStopAudio={stopPlayback}
        />

        <WonProfileSection />
      </main>

      <footer className="border-t border-[#E5DEC9] bg-[#FAF7F2] py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#6B655B]">
          <span>Wonny · Assistant vocal professionnel de Hugo Réant</span>
          <span>Paris, Île-de-France</span>
        </div>
      </footer>
    </div>
  );
}
