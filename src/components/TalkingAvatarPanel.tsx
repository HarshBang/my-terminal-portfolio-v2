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
  onAvatarStop?: () => void;
  onSwitchToTerminal?: () => void;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface CachedQaEntry {
  answer: string;
  ts: number;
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
const CACHE_KEY = "portfolio_qa_cache_v1";
const HISTORY_KEY = "portfolio_qa_history_v1";
const TOKENS_KEY = "portfolio_qa_tokens_v1";
const MAX_CACHE_ENTRIES = 50;
const MAX_HISTORY_MESSAGES = 8; // last 4 turns
const SESSION_TOKEN_LIMIT = 10000;
const TOKEN_WINDOW_MS = 60 * 60 * 1000; // 1 hour

function normalizeCacheKey(q: string): string {
  return q
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ");
}

function sanitizeForSpeech(text: string): string {
  return text
    .replace(/[*_`#]/g, "")
    .replace(/\bNext\.js\b/gi, "Next JS")
    .replace(/\bNode\.js\b/gi, "Node JS")
    .replace(/\bB\.Tech\.?/gi, "B Tech")
    .replace(/\bAI\/ML\b/gi, "AI and ML")
    .replace(/\bCI\/CD\b/gi, "CI CD")
    .replace(/(\d+(?:\.\d+)?)\/(\d+(?:,\d+)?)/g, "$1 out of $2")
    .replace(/([a-zA-Z])\/([a-zA-Z])/g, "$1 and $2")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function readLocalCache(key: string): string | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, CachedQaEntry>;
    return parsed[key]?.answer ?? null;
  } catch {
    return null;
  }
}

function writeLocalCache(key: string, answer: string): void {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const parsed: Record<string, CachedQaEntry> = raw ? JSON.parse(raw) : {};
    parsed[key] = { answer, ts: Date.now() };

    const entries = Object.entries(parsed);
    if (entries.length > MAX_CACHE_ENTRIES) {
      entries.sort((a, b) => a[1].ts - b[1].ts);
      const trimmed = entries.slice(entries.length - MAX_CACHE_ENTRIES);
      localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(trimmed)));
    } else {
      localStorage.setItem(CACHE_KEY, JSON.stringify(parsed));
    }
  } catch {
    // ignore storage quota errors
  }
}

function readSessionHistory(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatMessage[];
    return Array.isArray(parsed) ? parsed.slice(-MAX_HISTORY_MESSAGES) : [];
  } catch {
    return [];
  }
}

function writeSessionHistory(history: ChatMessage[]): void {
  try {
    sessionStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(history.slice(-MAX_HISTORY_MESSAGES))
    );
  } catch {
    // ignore storage errors
  }
}

function readTokenUsage(): { tokens: number; resetAt: number } {
  const now = Date.now();
  try {
    const raw = localStorage.getItem(TOKENS_KEY);
    if (!raw) return { tokens: 0, resetAt: now + TOKEN_WINDOW_MS };
    const parsed = JSON.parse(raw) as { tokens?: number; resetAt?: number };
    if (!parsed.resetAt || now > parsed.resetAt) {
      const fresh = { tokens: 0, resetAt: now + TOKEN_WINDOW_MS };
      localStorage.setItem(TOKENS_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return { tokens: parsed.tokens ?? 0, resetAt: parsed.resetAt };
  } catch {
    return { tokens: 0, resetAt: now + TOKEN_WINDOW_MS };
  }
}

function addTokenUsage(delta: number): number {
  const current = readTokenUsage();
  const next = {
    tokens: current.tokens + delta,
    resetAt: current.resetAt,
  };
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next.tokens;
}

export default function TalkingAvatarPanel({
  onAvatarThinking,
  onAvatarSpeakStart,
  onAvatarStop,
  onSwitchToTerminal,
}: TalkingAvatarPanelProps) {
  const [lastAsked, setLastAsked] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [speechRate, setSpeechRate] = useState<number>(1.35);
  const [sessionTokens, setSessionTokens] = useState<number>(0);
  const [isLimitReached, setIsLimitReached] = useState<boolean>(false);
  const [limitToastVisible, setLimitToastVisible] = useState<boolean>(false);
  const [showInfoDialog, setShowInfoDialog] = useState<boolean>(false);
  const [avatarMode, setAvatarMode] = useState<"loading" | "3d" | "fallback">(
    "loading"
  );

  const avatarContainerRef = useRef<HTMLDivElement | null>(null);
  const avatarInstanceRef = useRef<TalkingAvatar | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speakRequestIdRef = useRef(0);

  // Restore session token count (auto-resets every hour)
  useEffect(() => {
    const { tokens } = readTokenUsage();
    setSessionTokens(tokens);
    if (tokens >= SESSION_TOKEN_LIMIT) {
      setIsLimitReached(true);
    }
  }, []);

  // Auto-dismiss limit toast after 7 seconds
  useEffect(() => {
    if (!limitToastVisible) return;
    const timer = setTimeout(() => setLimitToastVisible(false), 7000);
    return () => clearTimeout(timer);
  }, [limitToastVisible]);

  // Close info dialog on Escape key
  useEffect(() => {
    if (!showInfoDialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowInfoDialog(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showInfoDialog]);

  // Initialize 3D Kenji TalkingAvatar with 2D fallback on failure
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

  const stopSpeaking = useCallback(
    (notifyTerminal = false) => {
      speakRequestIdRef.current += 1;
      avatarInstanceRef.current?.stopSpeaking();
      if (fallbackAudioRef.current) {
        fallbackAudioRef.current.pause();
        fallbackAudioRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsThinking(false);
      setIsSpeaking(false);
      if (notifyTerminal) {
        onAvatarStop?.();
      }
    },
    [onAvatarStop]
  );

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
      utterance.lang = "en-IN";
      if (selectedVoiceURI) {
        const chosen = voices.find((v) => v.voiceURI === selectedVoiceURI);
        if (chosen) utterance.voice = chosen;
      }
      utterance.rate = speechRate;
      utterance.pitch = 1.0;
      utterance.onstart = () => {
        setIsThinking(false);
        setIsSpeaking(true);
        onAvatarSpeakStart?.(questionText, text, charSpeedMs);
      };
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => {
        setIsThinking(false);
        setIsSpeaking(false);
      };
      window.speechSynthesis.speak(utterance);
    },
    [onAvatarSpeakStart, selectedVoiceURI, speechRate, voices]
  );

  const fetchAnswerFromLlmOrFallback = useCallback(
    async (
      questionText: string
    ): Promise<{ answer: string; tokensUsed: number }> => {
      const normalizedKey = normalizeCacheKey(questionText);
      const cached = readLocalCache(normalizedKey);
      if (cached) {
        const history = readSessionHistory();
        writeSessionHistory([
          ...history,
          { role: "user", content: questionText },
          { role: "assistant", content: cached },
        ]);
        return { answer: cached, tokensUsed: 0 };
      }

      // If hourly token quota is exhausted, skip LLM call until reset
      const currentUsage = readTokenUsage();
      setSessionTokens(currentUsage.tokens);
      if (currentUsage.tokens >= SESSION_TOKEN_LIMIT) {
        setIsLimitReached(true);
        setLimitToastVisible(true);
        const local = answerPortfolioQuestion(questionText);
        writeSessionHistory([
          ...readSessionHistory(),
          { role: "user", content: questionText },
          { role: "assistant", content: local.answer },
        ]);
        return { answer: local.answer, tokensUsed: 0 };
      }

      const history = readSessionHistory();
      const callChat = async (endpoint: string) => {
        const r = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: questionText, history }),
        });
        if (!r.ok) throw new Error(`Chat HTTP ${r.status}`);
        return r.json() as Promise<{
          answer?: string;
          tokensUsed?: number;
          fallback?: boolean;
          source?: string;
        }>;
      };

      try {
        let data;
        const isLocalhost =
          typeof window !== "undefined" &&
          (window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1");

        try {
          data = await callChat("/api/chat");
        } catch (err) {
          if (!isLocalhost) throw err;
          data = await callChat("http://localhost:3001/api/chat");
        }

        if (data.fallback || !data.answer) {
          setIsLimitReached(true);
          setLimitToastVisible(true);
          throw new Error("Fallback requested");
        }

        const tokens = typeof data.tokensUsed === "number" ? data.tokensUsed : 0;

        if (data.source === "groq") {
          writeLocalCache(normalizedKey, data.answer);
        }
        writeSessionHistory([
          ...history,
          { role: "user", content: questionText },
          { role: "assistant", content: data.answer },
        ]);
        return { answer: data.answer, tokensUsed: tokens };
      } catch {
        setLimitToastVisible(true);
        const local = answerPortfolioQuestion(questionText);
        writeSessionHistory([
          ...history,
          { role: "user", content: questionText },
          { role: "assistant", content: local.answer },
        ]);
        return { answer: local.answer, tokensUsed: 0 };
      }
    },
    []
  );

  const speakText = useCallback(
    async (
      questionText: string,
      answerText: string,
      tokensUsed: number,
      requestId: number
    ) => {
      const charSpeedMs = Math.max(
        28,
        Math.min(70, Math.round(1000 / (14 * speechRate)))
      );
      const spokenText = sanitizeForSpeech(answerText);

      const commitResponseAndTokens = () => {
        setIsThinking(false);
        setIsSpeaking(true);
        if (tokensUsed > 0) {
          setSessionTokens(addTokenUsage(tokensUsed));
        }
        onAvatarSpeakStart?.(questionText, answerText, charSpeedMs);
      };

      try {
        const fetchTts = async (endpoint: string) => {
          const r = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: spokenText, rate: speechRate }),
          });
          if (!r.ok) throw new Error(`TTS HTTP ${r.status}`);
          return r.arrayBuffer();
        };

        let audioBuffer: ArrayBuffer;
        const isLocalhost =
          typeof window !== "undefined" &&
          (window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1");

        try {
          audioBuffer = await fetchTts("/api/tts");
        } catch (err) {
          if (!isLocalhost) throw err;
          audioBuffer = await fetchTts("http://localhost:3001/api/tts");
        }

        if (requestId !== speakRequestIdRef.current) return;

        if (avatarMode === "3d" && avatarInstanceRef.current) {
          avatarInstanceRef.current.setStatus("listening");
          commitResponseAndTokens();
          await avatarInstanceRef.current.speak(audioBuffer);
          if (requestId === speakRequestIdRef.current) {
            setIsSpeaking(false);
          }
          return;
        }

        const blob = new Blob([audioBuffer], { type: "audio/mpeg" });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        fallbackAudioRef.current = audio;
        audio.onplay = () => {
          commitResponseAndTokens();
        };
        audio.onended = () => {
          URL.revokeObjectURL(url);
          setIsSpeaking(false);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          if (tokensUsed > 0) {
            setSessionTokens(addTokenUsage(tokensUsed));
          }
          speakWithBrowserFallback(questionText, spokenText);
        };
        await audio.play();
      } catch {
        if (requestId !== speakRequestIdRef.current) return;
        if (avatarInstanceRef.current) {
          avatarInstanceRef.current.setStatus("listening");
        }
        if (tokensUsed > 0) {
          setSessionTokens(addTokenUsage(tokensUsed));
        }
        speakWithBrowserFallback(questionText, spokenText);
      }
    },
    [avatarMode, onAvatarSpeakStart, speakWithBrowserFallback, speechRate]
  );

  const handleVoiceQuestion = useCallback(
    async (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;

      stopSpeaking();
      const requestId = ++speakRequestIdRef.current;
      setIsThinking(true);
      setIsSpeaking(false);
      setLastAsked(cleaned);
      onAvatarThinking?.(cleaned);

      if (avatarMode === "3d" && avatarInstanceRef.current) {
        avatarInstanceRef.current.setStatus("thinking");
      }

      const { answer, tokensUsed } = await fetchAnswerFromLlmOrFallback(cleaned);
      if (requestId !== speakRequestIdRef.current) return;

      await speakText(cleaned, answer, tokensUsed, requestId);
    },
    [
      avatarMode,
      fetchAnswerFromLlmOrFallback,
      onAvatarThinking,
      speakText,
      stopSpeaking,
    ]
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
        void handleVoiceQuestion(transcript);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const remainingTokens = Math.max(0, SESSION_TOKEN_LIMIT - sessionTokens);
  const tokensExhausted = isLimitReached || remainingTokens === 0;

  return (
    <div
      className="relative w-full h-full flex flex-col justify-center gap-3 py-1 select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* 7-second Auto-Dismissing Limit Toast */}
      {limitToastVisible && (
        <div
          role="status"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 lg:static lg:translate-x-0 z-40 w-[92%] max-w-sm lg:w-full rounded-lg border border-red-500/50 bg-black/95 px-3 py-2 text-[11px] font-mono text-gray-200 shadow-lg flex items-center justify-between gap-2"
        >
          <span className="leading-snug">
            Hourly AI limit reached — avatar replies will now use keyword-based
            local Q&amp;A, or type &apos;help&apos; in{" "}
            {onSwitchToTerminal ? (
              <button
                type="button"
                onClick={() => {
                  setLimitToastVisible(false);
                  onSwitchToTerminal();
                }}
                className="text-green-400 hover:underline font-semibold cursor-pointer"
              >
                Try CLI
              </button>
            ) : (
              "Try CLI"
            )}
            .
          </span>
          <button
            type="button"
            onClick={() => setLimitToastVisible(false)}
            aria-label="Close notice"
            className="text-gray-400 hover:text-red-400 flex-shrink-0 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Info Dialog */}
      {showInfoDialog && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-xl border border-green-500/50 bg-black p-4 font-mono text-xs shadow-lg">
            <div className="flex items-center justify-between border-b border-gray-800 pb-2 mb-3">
              <span className="text-green-400 font-bold">
                Harsh&apos;s Digital Doppelgänger
              </span>
              <button
                type="button"
                onClick={() => setShowInfoDialog(false)}
                className="text-gray-400 hover:text-red-400 cursor-pointer"
                aria-label="Close info dialog"
              >
                ✕
              </button>
            </div>
            <p className="text-gray-200 leading-relaxed">
              This is Harsh&apos;s voice-enabled digital doppelgänger. Ask about
              my internships, projects, research, or tech stack!
            </p>
            <p className="text-cyan-400 my-3">
              Remaining tokens:{" "}
              <span
                className={`font-bold ${
                  tokensExhausted ? "text-red-400" : "text-green-400"
                }`}
              >
                {remainingTokens.toLocaleString()}
              </span>{" "}
              / {SESSION_TOKEN_LIMIT.toLocaleString()}{" "}
              <span className="text-gray-400">(resets hourly)</span>
            </p>
            <p className="text-gray-400 text-[11px] leading-relaxed">
              Once the token limit is reached, it automatically switches to
              offline Q&amp;A—or you can explore everything using the terminal
              commands on the right.
            </p>
          </div>
        </div>
      )}

      {/* Holographic Avatar Card */}
      <div
        className={`relative avatar-holo-card flex flex-col items-center p-3 sm:p-4 lg:p-5 overflow-hidden ${
          isSpeaking ? "is-speaking" : isListening ? "is-listening" : ""
        }`}
      >
        <div className="w-full flex items-center justify-between text-[11px] h-6 mb-1">
          <span className="text-gray-500 font-mono">
            Tokens:{" "}
            <span
              className={tokensExhausted ? "text-red-400 font-bold" : "text-cyan-400"}
            >
              {sessionTokens.toLocaleString()}
            </span>{" "}
            / 10k
          </span>
          <div className="flex items-center gap-2">
            {(isListening || isThinking || isSpeaking) && (
              <span
                className={`flex items-center gap-1.5 ${
                  isThinking ? "text-yellow-400" : "text-green-400"
                }`}
              >
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    isListening
                      ? "bg-cyan-400 animate-ping"
                      : isThinking
                        ? "bg-yellow-400 animate-pulse"
                        : "bg-green-400 animate-pulse"
                  }`}
                />
                {isListening
                  ? "Listening..."
                  : isThinking
                    ? "Thinking..."
                    : "Speaking"}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowInfoDialog((prev) => !prev)}
              title="Avatar info & token limit"
              aria-label="Avatar info and token limit"
              className="w-6 h-6 rounded-full border border-gray-700 bg-black/80 text-cyan-400 hover:border-green-500 hover:text-green-400 flex items-center justify-center text-[11px] font-mono transition-colors cursor-pointer"
            >
              i
            </button>
          </div>
        </div>

        {/* 3D Kenji Avatar Container + 2D Fallback */}
        <div className="relative w-44 h-44 sm:w-52 sm:h-52 lg:w-64 lg:h-64 rounded-2xl overflow-hidden flex items-center justify-center">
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
              title={isListening ? "Cancel listening" : "Ask by voice"}
              className={`px-3.5 py-2 rounded-md text-xs font-mono border transition-colors cursor-pointer ${
                isListening
                  ? "bg-red-500/20 border-red-400 text-red-300 hover:bg-red-500/30"
                  : "bg-black/70 border-gray-700 text-green-400 hover:border-green-500"
              }`}
            >
              {isListening ? "✕ Cancel" : "🎤 Talk"}
            </button>
          )}
          {(isThinking || isSpeaking) && (
            <button
              type="button"
              onClick={() => stopSpeaking(true)}
              title="Stop"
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
