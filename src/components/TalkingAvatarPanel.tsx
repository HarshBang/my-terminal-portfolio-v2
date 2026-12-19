"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AVATARS, TalkingAvatar } from "@interviewflowai/talking-avatar";
import { answerPortfolioQuestion } from "@/lib/localQa";

interface TalkingAvatarPanelProps {
  onAvatarThinking?: (question: string) => void;
  onAvatarSpeakStart?: (
    question: string,
    answer: string,
    charSpeedMs: number
  ) => void;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SPEED_OPTIONS = [1.0, 1.2, 1.35, 1.5, 1.75];

export default function TalkingAvatarPanel({
  onAvatarThinking,
  onAvatarSpeakStart,
}: TalkingAvatarPanelProps) {
  const [lastAsked, setLastAsked] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [speechRate, setSpeechRate] = useState<number>(1.35);
  const [avatarMode, setAvatarMode] = useState<"loading" | "3d" | "fallback">(
    "loading"
  );

  const avatarContainerRef = useRef<HTMLDivElement | null>(null);
  const avatarInstanceRef = useRef<TalkingAvatar | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speakRequestIdRef = useRef(0);

  // Initialize 3D male TalkingAvatar with 2D fallback on failure
  useEffect(() => {
    const container = avatarContainerRef.current;
    if (!container) return;

    let disposed = false;
    let instance: TalkingAvatar | null = null;

    try {
      instance = new TalkingAvatar({
        container,
        avatarUrl: AVATARS.kenji,
        onError: () => {
          if (!disposed) setAvatarMode("fallback");
        },
      });
      avatarInstanceRef.current = instance;

      instance.ready
        .then(() => {
          if (!disposed) setAvatarMode("3d");
        })
        .catch(() => {
          if (!disposed) setAvatarMode("fallback");
        });
    } catch {
      setAvatarMode("fallback");
    }

    return () => {
      disposed = true;
      if (instance) {
        instance.dispose();
      }
      avatarInstanceRef.current = null;
    };
  }, []);

  // Initialize browser speech recognition + fallback speechSynthesis voices
  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setMicSupported(
      Boolean(win.SpeechRecognition || win.webkitSpeechRecognition)
    );

    if ("speechSynthesis" in window) {
      setTtsSupported(true);

      const loadVoices = () => {
        const allVoices = window.speechSynthesis.getVoices();
        const englishVoices = allVoices.filter((v) =>
          v.lang.toLowerCase().startsWith("en")
        );
        const list = englishVoices.length > 0 ? englishVoices : allVoices;
        setVoices(list);
        if (list.length > 0 && !selectedVoiceURI) {
          const preferred =
            list.find((v) => v.name.toLowerCase().includes("prabhat")) ||
            list.find((v) => v.lang.toLowerCase() === "en-in") ||
            list.find((v) => v.name.includes("Natural")) ||
            list.find((v) => v.default) ||
            list[0];
          if (preferred) setSelectedVoiceURI(preferred.voiceURI);
        }
      };

      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.onvoiceschanged = null;
      }
      if (fallbackAudioRef.current) {
        fallbackAudioRef.current.pause();
        fallbackAudioRef.current = null;
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [selectedVoiceURI]);

  const stopSpeaking = useCallback(() => {
    speakRequestIdRef.current += 1;
    avatarInstanceRef.current?.stopSpeaking();
    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.pause();
      fallbackAudioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakWithBrowserFallback = useCallback(
    (questionText: string, text: string) => {
      const charSpeedMs = Math.max(
        28,
        Math.min(70, Math.round(1000 / (14 * speechRate)))
      );
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        onAvatarSpeakStart?.(questionText, text, charSpeedMs);
        setIsSpeaking(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      if (selectedVoiceURI) {
        const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI);
        if (chosen) utterance.voice = chosen;
      }
      utterance.rate = speechRate;
      utterance.pitch = 1.0;
      utterance.onstart = () => {
        setIsSpeaking(true);
        onAvatarSpeakStart?.(questionText, text, charSpeedMs);
      };
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [onAvatarSpeakStart, selectedVoiceURI, speechRate, voices]
  );

  const speakText = useCallback(
    async (questionText: string, text: string) => {
      stopSpeaking();
      const requestId = ++speakRequestIdRef.current;
      setIsSpeaking(true);

      const charSpeedMs = Math.max(
        28,
        Math.min(70, Math.round(1000 / (14 * speechRate)))
      );

      if (avatarMode === "3d" && avatarInstanceRef.current) {
        avatarInstanceRef.current.setStatus("thinking");
      }

      try {
        const fetchTts = async (endpoint: string) => {
          const r = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, rate: speechRate }),
          });
          if (!r.ok) throw new Error(`TTS HTTP ${r.status}`);
          return r.arrayBuffer();
        };

        let audioBuffer: ArrayBuffer;
        try {
          audioBuffer = await fetchTts("/api/tts");
        } catch {
          // In local npm run dev, use companion dev-tts server on port 3001
          audioBuffer = await fetchTts("http://localhost:3001/api/tts");
        }

        if (requestId !== speakRequestIdRef.current) return;

        if (avatarMode === "3d" && avatarInstanceRef.current) {
          avatarInstanceRef.current.setStatus("listening");
          onAvatarSpeakStart?.(questionText, text, charSpeedMs);
          await avatarInstanceRef.current.speak(audioBuffer);
          setIsSpeaking(false);
          return;
        }

        // Play MP3 on 2D fallback if 3D avatar is unavailable
        const blob = new Blob([audioBuffer], { type: "audio/mpeg" });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        fallbackAudioRef.current = audio;
        audio.onplay = () => {
          onAvatarSpeakStart?.(questionText, text, charSpeedMs);
        };
        audio.onended = () => {
          URL.revokeObjectURL(url);
          setIsSpeaking(false);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          speakWithBrowserFallback(questionText, text);
        };
        await audio.play();
      } catch {
        // Fallback to browser speechSynthesis when /api/tts is unavailable (e.g., plain npm run dev)
        if (avatarInstanceRef.current) {
          avatarInstanceRef.current.setStatus("listening");
        }
        speakWithBrowserFallback(questionText, text);
      }
    },
    [
      avatarMode,
      onAvatarSpeakStart,
      speakWithBrowserFallback,
      speechRate,
      stopSpeaking,
    ]
  );

  const handleVoiceQuestion = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      const result = answerPortfolioQuestion(cleaned);
      setLastAsked(cleaned);
      onAvatarThinking?.(cleaned);
      void speakText(cleaned, result.answer);
    },
    [onAvatarThinking, speakText]
  );

  const toggleMic = () => {
    if (typeof window === "undefined") return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    stopSpeaking();
    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        handleVoiceQuestion(transcript);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  return (
    <div
      className="w-full h-full flex flex-col justify-center gap-3 py-1 select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Holographic Avatar Card */}
      <div
        className={`avatar-holo-card flex flex-col items-center p-5 overflow-hidden ${
          isSpeaking ? "is-speaking" : isListening ? "is-listening" : ""
        }`}
      >
        <div className="w-full flex items-center justify-end text-[11px] h-4 mb-1">
          {(isListening || isSpeaking) && (
            <span className="flex items-center gap-1.5 text-green-400">
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  isListening
                    ? "bg-cyan-400 animate-ping"
                    : "bg-green-400 animate-pulse"
                }`}
              />
              {isListening ? "Listening..." : "Speaking"}
            </span>
          )}
        </div>

        {/* 3D Male Avatar Container + 2D Fallback */}
        <div className="relative w-56 h-56 sm:w-60 sm:h-60 lg:w-64 lg:h-64 rounded-2xl overflow-hidden flex items-center justify-center">
          <div
            ref={avatarContainerRef}
            className={`w-full h-full ${
              avatarMode === "fallback" ? "hidden" : "block"
            }`}
          />

          {avatarMode === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-mono text-green-400 animate-pulse">
                Loading avatar...
              </span>
            </div>
          )}

          {avatarMode === "fallback" && (
            <img
              src="/avatar.png"
              alt="Harsh Bang avatar"
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          {avatarMode === "fallback" && (isSpeaking || isListening) && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-end gap-1 px-2.5 py-1 rounded-full bg-black/80 border border-green-500/40">
              <span className="w-1 h-3 bg-green-400 rounded-full eq-bar-1" />
              <span className="w-1 h-4 bg-cyan-400 rounded-full eq-bar-2" />
              <span className="w-1 h-2.5 bg-green-400 rounded-full eq-bar-3" />
              <span className="w-1 h-3.5 bg-cyan-400 rounded-full eq-bar-4" />
            </div>
          )}
        </div>

        {/* Voice Controls */}
        <div className="w-full flex flex-wrap items-center justify-center gap-2.5 mt-4">
          {micSupported && (
            <button
              type="button"
              onClick={toggleMic}
              title={isListening ? "Stop listening" : "Ask by voice"}
              className={`px-3.5 py-2 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                isListening
                  ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                  : "bg-black/70 border-gray-700 text-green-400 hover:border-green-500"
              }`}
            >
              {isListening ? "● Listening" : "🎤 Talk"}
            </button>
          )}
          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              title="Stop speaking"
              className="px-3.5 py-2 rounded-md text-xs font-mono border bg-red-500/20 border-red-400 text-red-300 hover:bg-red-500/30 transition-colors cursor-pointer"
            >
              ■ Stop
            </button>
          )}
          {(ttsSupported || avatarMode === "3d") && (
            <button
              type="button"
              onClick={() => {
                const idx = SPEED_OPTIONS.indexOf(speechRate);
                const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
                setSpeechRate(next);
              }}
              title="Change voice speed"
              className="px-3.5 py-2 rounded-md text-xs font-mono border bg-black/70 border-gray-700 text-cyan-400 hover:border-cyan-400 transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
                aria-hidden="true"
              >
                <path d="m12 14 4-4" />
                <path d="M3.34 19a10 10 0 1 1 17.32 0" />
              </svg>
              {speechRate}x
            </button>
          )}
        </div>
      </div>

      {/* Show only what the user asked below avatar */}
      {lastAsked && (
        <div className="bg-black/80 border border-gray-800 rounded-xl px-3 py-2 text-xs font-mono">
          <p className="text-cyan-400 break-words">
            <span className="text-gray-500 mr-1">You asked:</span>
            {lastAsked}
          </p>
        </div>
      )}
    </div>
  );
}
