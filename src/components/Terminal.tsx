"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { PORTFOLIO_DATA } from "@/data/portfolioData";
import TalkingAvatarPanel from "@/components/TalkingAvatarPanel";

function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!now) return <span>--:--</span>;

  return (
    <span>
      {now.toLocaleDateString("en-US", { month: "short", day: "numeric" })},{" "}
      {now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })}
    </span>
  );
}

function LinkChainIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-3.5 h-3.5 inline-block"
      aria-hidden="true"
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function Typewriter({
  text,
  speed = 14,
  terminalRef,
}: {
  text: string;
  speed?: number;
  terminalRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [displayed, setDisplayed] = useState("");

  useEffect(() => {
    let i = 0;
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      setDisplayed(text);
      if (terminalRef.current) {
        terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
      }
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent("typewriterComplete"));
      }, 30);
    };

    const timer = setInterval(() => {
      setDisplayed(text.slice(0, i + 1));
      if (terminalRef.current) {
        terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
      }
      i += 1;
      if (i >= text.length) {
        finish();
      }
    }, speed);

    window.addEventListener("typewriterSkip", finish);
    return () => {
      clearInterval(timer);
      window.removeEventListener("typewriterSkip", finish);
    };
  }, [text, speed, terminalRef]);

  return <span className="whitespace-pre-wrap">{displayed}</span>;
}

function BulletLine({
  text,
  terminalRef,
  trailing,
}: {
  text: string;
  terminalRef: React.RefObject<HTMLDivElement | null>;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex items-start pl-3">
      <span className="mr-2 flex-shrink-0 text-gray-400">-</span>
      <span className="flex-1 min-w-0">
        <Typewriter text={text} speed={10} terminalRef={terminalRef} />
        {trailing}
      </span>
    </div>
  );
}

const HELP_TEXT = [
  "Available commands:",
  "  who        - About me",
  "  work       - Projects I've built",
  "  tech       - My tech stack",
  "  jobs       - Work experience",
  "  study      - Education background",
  "  wins       - Publications, Certifications & Achievements",
  "  resume     - Download CV",
  "  ping       - Contact info",
  "  ls         - Show only commands",
  "  pwd        - Print working directory",
  "  cls        - Clear screen",
  "  hack       - Enter the matrix",
  "  sudo       - Super User DO",
  "",
].join("\n");

const HACK_TEXT = [
  "Initiating hack sequence...",
  "[████████████████████████████████] 100%",
  "Scanning system vulnerabilities...",
  "[████████████████████████████████] 100%",
  "",
  "BREACH SUCCESSFUL!",
  "╔══════════════════════════════════╗",
  "║   WELCOME TO THE MATRIX, NEO     ║",
  "║                                  ║",
  "║   01001000 01100001 01110010     ║",
  "║   01110011 01101000 00100000     ║",
  "║   01000010 01100001 01101110     ║",
  "║   01100111 00001010             ║",
  "║                                  ║",
  "║   Translation: 'Harsh Bang'      ║",
  "║                                  ║",
  "║   System Status: FULLY HACKED    ║",
  "║   Coffee Level: MAXIMUM          ║",
  "║   Bugs Fixed: ∞                  ║",
  "╚══════════════════════════════════╝",
  "",
  "The only way out is through my portfolio...",
  "Type 'work' to see what I've actually built!",
  "",
].join("\n");

const SUDO_TEXT = [
  "Requesting admin privileges...",
  "[█████████] 30%",
  "",
  "ACCESS DENIED... unless?",
  "",
  "╭─────────────────────────────────╮",
  "│  Want to be a super admin?      │",
  "│                                 │",
  "│   - Hire me for your team!      │",
  "│   - Let's collaborate on cool   │",
  "│     AI/ML & full-stack projects │",
  "│                                 │",
  "│  Type 'ping' to reach out!      │",
  "╰─────────────────────────────────╯",
  "",
  "Hint: The real sudo access comes with a job offer",
  "",
].join("\n");

export default function Terminal() {
  const [input, setInput] = useState("");
  const [historyOutput, setHistoryOutput] = useState<React.ReactNode[]>([]);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [isTyping, setIsTyping] = useState(false);
  const [cursorPos, setCursorPos] = useState(0);
  const [isMultiLine, setIsMultiLine] = useState(false);
  const [showMobileAvatar, setShowMobileAvatar] = useState(true);
  const [initSeconds, setInitSeconds] = useState(0);

  const mobileTerminalRef = useRef<HTMLDivElement | null>(null);
  const desktopTerminalRef = useRef<HTMLDivElement | null>(null);
  const desktopInputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const keyCounterRef = useRef(0);
  const pendingThinkingKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setInitSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getActiveTerminalRef = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      return mobileTerminalRef;
    }
    return desktopTerminalRef;
  }, []);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      if (desktopTerminalRef.current) {
        desktopTerminalRef.current.scrollTop =
          desktopTerminalRef.current.scrollHeight;
      }
      if (mobileTerminalRef.current) {
        mobileTerminalRef.current.scrollTop =
          mobileTerminalRef.current.scrollHeight;
      }
    }, 10);
  }, []);

  const focusInput = useCallback(() => {
    if (isTyping || typeof window === "undefined") return;
    if (window.innerWidth < 1024) {
      if (!showMobileAvatar) {
        mobileInputRef.current?.focus();
      }
    } else {
      desktopInputRef.current?.focus();
    }
  }, [isTyping, showMobileAvatar]);

  useEffect(() => {
    focusInput();
  }, [focusInput]);

  useEffect(() => {
    scrollToBottom();
  }, [historyOutput, scrollToBottom]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const onResize = () => scrollToBottom();
    window.visualViewport.addEventListener("resize", onResize);
    return () => window.visualViewport?.removeEventListener("resize", onResize);
  }, [scrollToBottom]);

  useEffect(() => {
    const onComplete = () => {
      if (!isMultiLine) {
        setIsTyping(false);
      }
      scrollToBottom();
      setTimeout(focusInput, 100);
    };
    window.addEventListener("typewriterComplete", onComplete);
    return () => window.removeEventListener("typewriterComplete", onComplete);
  }, [isMultiLine, focusInput, scrollToBottom]);

  const handleAvatarThinking = useCallback((question: string) => {
    if (typeof window === "undefined") {
      return;
    }

    const cmdLineKey = `avatar-q-${keyCounterRef.current++}`;
    const thinkingKey = `avatar-think-${keyCounterRef.current++}`;
    pendingThinkingKeyRef.current = thinkingKey;

    const cmdLine = (
      <div key={cmdLineKey} className="mt-3 break-words">
        <span className="text-cyan-400 mr-2">bang@portfolio:~$</span>
        <span className="text-green-500">&quot;{question}&quot;</span>
      </div>
    );

    const thinkingLine = (
      <div
        key={thinkingKey}
        className="pl-3 text-gray-400 italic animate-pulse"
      >
        Thinking...
      </div>
    );

    setHistoryOutput((prev) => [...prev, cmdLine, thinkingLine]);
    setIsTyping(true);
  }, []);

  const handleAvatarSpeakStart = useCallback(
    (_question: string, answer: string, charSpeedMs: number) => {
      if (typeof window === "undefined") {
        return;
      }

      const activeRef = getActiveTerminalRef();
      const thinkingKey = pendingThinkingKeyRef.current;
      pendingThinkingKeyRef.current = null;
      const resKey = `avatar-a-${keyCounterRef.current++}`;
      const answerNode = (
        <div key={resKey} className="pl-3 text-gray-200">
          <Typewriter
            text={answer}
            speed={charSpeedMs}
            terminalRef={activeRef}
          />
        </div>
      );

      setHistoryOutput((prev) => {
        if (thinkingKey) {
          return prev.map((node) =>
            React.isValidElement(node) && node.key === thinkingKey
              ? answerNode
              : node
          );
        }
        return [...prev, answerNode];
      });
    },
    [getActiveTerminalRef]
  );

  const handleAvatarStop = useCallback(() => {
    const thinkingKey = pendingThinkingKeyRef.current;
    if (thinkingKey) {
      pendingThinkingKeyRef.current = null;
      const stoppedKey = `avatar-stop-${keyCounterRef.current++}`;
      setHistoryOutput((prev) =>
        prev.map((node) =>
          React.isValidElement(node) && node.key === thinkingKey ? (
            <div key={stoppedKey} className="pl-3 text-gray-500 italic">
              Stopped.
            </div>
          ) : (
            node
          )
        )
      );
      setIsTyping(false);
      return;
    }

    window.dispatchEvent(new CustomEvent("typewriterSkip"));
  }, []);

  const scheduleSequence = useCallback(
    (
      cmdLine: React.ReactNode,
      items: Array<{ node: React.ReactNode; durationMs: number }>
    ) => {
      setIsMultiLine(true);
      setHistoryOutput((prev) => [...prev, cmdLine]);
      setIsTyping(true);

      let delay = 0;
      for (const item of items) {
        const outKey = `out-${keyCounterRef.current++}`;
        setTimeout(() => {
          setHistoryOutput((prev) => [
            ...prev,
            React.isValidElement(item.node)
              ? React.cloneElement(item.node, { key: outKey })
              : item.node,
          ]);
          scrollToBottom();
        }, delay);
        delay += item.durationMs;
      }

      setTimeout(() => {
        setIsTyping(false);
        setIsMultiLine(false);
        scrollToBottom();
        setTimeout(focusInput, 100);
      }, delay + 250);
    },
    [focusInput, scrollToBottom]
  );

  const executeCommand = useCallback(
    (rawCommand: string) => {
      const cmd = rawCommand.trim().toLowerCase();
      if (!cmd) return;

      setCmdHistory((prev) => [cmd, ...prev]);
      setHistoryIdx(-1);

      const activeRef = getActiveTerminalRef();
      const cmdLineKey = `cmd-${keyCounterRef.current++}`;
      const cmdLine = (
        <div key={cmdLineKey} className="mt-3 break-words">
          <span className="text-cyan-400 mr-2">bang@portfolio:~$</span>
          <span className="text-green-500">{rawCommand}</span>
        </div>
      );

      if (cmd === "cls" || cmd === "clear") {
        setHistoryOutput([]);
        setInput("");
        setCursorPos(0);
        setIsTyping(false);
        setTimeout(focusInput, 100);
        return;
      }

      if (cmd === "work") {
        const items: Array<{ node: React.ReactNode; durationMs: number }> = [];
        for (const project of PORTFOLIO_DATA.projects) {
          items.push({
            node: (
              <div className="mt-3 text-yellow-400 font-bold">
                {project.title}{" "}
                <span className="text-gray-400 font-normal text-xs">
                  | {project.tech}
                </span>
              </div>
            ),
            durationMs: 120,
          });
          for (const bullet of project.bullets) {
            items.push({
              node: <BulletLine text={bullet} terminalRef={activeRef} />,
              durationMs: bullet.length * 10 + 80,
            });
          }
          if (project.githubUrl) {
            items.push({
              node: (
                <div className="flex items-start pl-3">
                  <span className="mr-2 flex-shrink-0 text-gray-400">-</span>
                  <span>
                    GitHub:{" "}
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-red-400 hover:underline font-bold"
                    >
                      {project.githubLabel || project.githubUrl}
                    </a>
                  </span>
                </div>
              ),
              durationMs: 120,
            });
          }
        }
        scheduleSequence(cmdLine, items);
        setInput("");
        setCursorPos(0);
        return;
      }

      if (cmd === "tech") {
        const items: Array<{ node: React.ReactNode; durationMs: number }> = [];
        for (const group of PORTFOLIO_DATA.tech) {
          items.push({
            node: (
              <div className="mt-3 text-yellow-400 font-bold">
                {group.heading}
              </div>
            ),
            durationMs: 100,
          });
          items.push({
            node: <BulletLine text={group.items} terminalRef={activeRef} />,
            durationMs: group.items.length * 10 + 80,
          });
        }
        scheduleSequence(cmdLine, items);
        setInput("");
        setCursorPos(0);
        return;
      }

      if (cmd === "jobs") {
        const items: Array<{ node: React.ReactNode; durationMs: number }> = [];
        for (const job of PORTFOLIO_DATA.jobs) {
          items.push({
            node: (
              <div className="mt-3 text-yellow-400 font-bold">{job.heading}</div>
            ),
            durationMs: 120,
          });
          for (const bullet of job.bullets) {
            items.push({
              node: <BulletLine text={bullet} terminalRef={activeRef} />,
              durationMs: bullet.length * 10 + 80,
            });
          }
        }
        scheduleSequence(cmdLine, items);
        setInput("");
        setCursorPos(0);
        return;
      }

      if (cmd === "wins") {
        const { publication, certifications, achievements, leadership } =
          PORTFOLIO_DATA.wins;
        const items: Array<{ node: React.ReactNode; durationMs: number }> = [
          {
            node: (
              <div className="mt-3 text-yellow-400 font-bold">Publication:</div>
            ),
            durationMs: 100,
          },
          {
            node: (
              <BulletLine text={publication.title} terminalRef={activeRef} />
            ),
            durationMs: publication.title.length * 10 + 80,
          },
          {
            node: (
              <div className="pl-7 text-gray-300">{publication.venue}</div>
            ),
            durationMs: 100,
          },
          {
            node: (
              <div className="pl-7">
                Link:{" "}
                <a
                  href={publication.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-400 hover:underline font-bold"
                >
                  {publication.urlLabel}
                </a>
              </div>
            ),
            durationMs: 120,
          },
          {
            node: (
              <div className="mt-3 text-yellow-400 font-bold">
                Certifications:
              </div>
            ),
            durationMs: 100,
          },
          ...certifications.map((cert) => ({
            node: (
              <BulletLine
                text={cert.label}
                terminalRef={activeRef}
                trailing={
                  cert.url ? (
                    <a
                      href={cert.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="View Credly badge"
                      aria-label={`Verify ${cert.label}`}
                      className="ml-2 text-red-400 hover:text-red-300 inline-flex items-center align-middle"
                    >
                      <LinkChainIcon />
                    </a>
                  ) : undefined
                }
              />
            ),
            durationMs: cert.label.length * 10 + 80,
          })),
          {
            node: (
              <div className="mt-3 text-yellow-400 font-bold">
                Achievements &amp; Patent:
              </div>
            ),
            durationMs: 100,
          },
          ...achievements.map((item) => ({
            node: <BulletLine text={item} terminalRef={activeRef} />,
            durationMs: item.length * 10 + 80,
          })),
          {
            node: (
              <div className="mt-3 text-yellow-400 font-bold">
                Position of Responsibility:
              </div>
            ),
            durationMs: 100,
          },
          ...leadership.map((item) => ({
            node: <BulletLine text={item} terminalRef={activeRef} />,
            durationMs: item.length * 10 + 80,
          })),
        ];
        scheduleSequence(cmdLine, items);
        setInput("");
        setCursorPos(0);
        return;
      }

      if (cmd === "ping") {
        const intro = "Feel free to reach out. I'm always open to connecting:";
        scheduleSequence(cmdLine, [
          {
            node: (
              <div>
                <Typewriter text={intro} speed={14} terminalRef={activeRef} />
              </div>
            ),
            durationMs: intro.length * 14 + 120,
          },
          {
            node: (
              <div className="flex items-center mt-2">
                <span>Email:</span>
                <a
                  href={`mailto:${PORTFOLIO_DATA.contact.email}`}
                  className="text-red-400 hover:underline font-bold ml-2"
                >
                  {PORTFOLIO_DATA.contact.email}
                </a>
              </div>
            ),
            durationMs: 150,
          },
          {
            node: (
              <div className="flex items-center mt-1">
                <span>LinkedIn:</span>
                <a
                  href={PORTFOLIO_DATA.contact.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-400 hover:underline font-bold ml-2"
                >
                  {PORTFOLIO_DATA.contact.linkedinLabel}
                </a>
              </div>
            ),
            durationMs: 150,
          },
          {
            node: (
              <div className="flex items-center mt-1">
                <span>GitHub:</span>
                <a
                  href={PORTFOLIO_DATA.contact.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-400 hover:underline font-bold ml-2"
                >
                  {PORTFOLIO_DATA.contact.githubLabel}
                </a>
              </div>
            ),
            durationMs: 150,
          },
        ]);
        setInput("");
        setCursorPos(0);
        return;
      }

      let responseText = "";
      switch (cmd) {
        case "help":
          responseText = HELP_TEXT.trimEnd();
          break;
        case "who":
          responseText = PORTFOLIO_DATA.who;
          break;
        case "study":
          responseText = `${PORTFOLIO_DATA.study.lines.join("\n")}\n\n${PORTFOLIO_DATA.study.coursework}`;
          break;
        case "ls":
          responseText =
            "All commands: who work tech jobs study wins ping resume ls pwd cls hack sudo";
          break;
        case "pwd":
          responseText = "~/projects/portfolio :: hosted on netlify";
          break;
        case "hack":
          responseText = HACK_TEXT.trimEnd();
          break;
        case "sudo":
          responseText = SUDO_TEXT.trimEnd();
          break;
        case "resume": {
          try {
            const link = document.createElement("a");
            link.href = PORTFOLIO_DATA.resumePath;
            link.download = PORTFOLIO_DATA.resumeFilename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            responseText =
              "✓ Resume download initiated! Check your downloads directory.";
          } catch {
            responseText =
              "✗ Resume file not found. Please contact me directly for my resume.";
          }
          break;
        }
        default:
          responseText = `Command not found: '${cmd}'.\nType 'help' for commands.`;
      }

      const resKey = `res-${keyCounterRef.current++}`;
      setHistoryOutput((prev) => [...prev, cmdLine]);
      setIsTyping(true);
      setTimeout(() => {
        setHistoryOutput((prev) => [
          ...prev,
          <div key={resKey}>
            <Typewriter
              text={responseText}
              speed={12}
              terminalRef={activeRef}
            />
          </div>,
        ]);
      }, 150);

      setInput("");
      setCursorPos(0);
    },
    [
      focusInput,
      getActiveTerminalRef,
      scheduleSequence,
    ]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      executeCommand(input);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (cmdHistory.length > 0 && historyIdx < cmdHistory.length - 1) {
        const nextIdx = historyIdx + 1;
        setHistoryIdx(nextIdx);
        const val = cmdHistory[nextIdx];
        setInput(val);
        setTimeout(() => {
          const el = e.currentTarget;
          if (el) {
            el.selectionStart = el.selectionEnd = val.length;
            setCursorPos(val.length);
          }
        }, 0);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIdx > 0) {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        const val = cmdHistory[nextIdx];
        setInput(val);
        setTimeout(() => {
          const el = e.currentTarget;
          if (el) {
            el.selectionStart = el.selectionEnd = val.length;
            setCursorPos(val.length);
          }
        }, 0);
      } else {
        setHistoryIdx(-1);
        setInput("");
        setCursorPos(0);
      }
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      setTimeout(() => {
        const el = e.currentTarget;
        if (el) {
          setCursorPos(el.selectionStart ?? 0);
        }
      }, 0);
    }
  };

  const welcomeBlock = (
    <div className="mb-1">
      <p>
        <span className="text-cyan-400">bang@portfolio:~$</span>{" "}
        <span className="text-green-500">welcome</span>
      </p>
      <p className="text-white">{PORTFOLIO_DATA.welcomeRole}</p>
      <p className="text-white mt-2">
        Welcome to my interactive portfolio terminal!
      </p>
      <p className="text-white">
        Type &apos;help&apos; to see available commands
        <span className="hidden lg:inline">
          {" "}
          (or use the voice avatar on the left).
        </span>
        <span className="lg:hidden">
          {" "}
          (or tap &apos;Talk to Avatar&apos; above).
        </span>
      </p>
    </div>
  );

  return (
    <div className="bg-black text-white font-mono text-sm w-full h-[100dvh] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 p-3 pb-0 lg:p-4 lg:pb-0 text-center lg:text-left">
        <h1 className="text-xl sm:text-2xl text-green-500 font-bold my-1 lg:my-0">
          {PORTFOLIO_DATA.name}
        </h1>
        <p className="text-gray-400 text-xs sm:text-sm leading-snug">
          AI/ML &amp; Full-Stack Engineer
          <span className="sm:hidden">,</span>
          <span className="hidden sm:inline"> | </span>
          <span className="block sm:inline">Building with Code &amp; Data</span>
        </p>
      </div>

      <hr className="border-gray-700 border-t-2 my-2 lg:my-4" />

      {/* Main Split Body */}
      <div
        onClick={focusInput}
        className="flex flex-1 overflow-hidden min-h-0 pr-1 sm:px-1 lg:px-4 2xl:px-2"
      >
        {/* Desktop Left Panel: Local Voice Q&A Avatar */}
        <div className="hidden lg:flex lg:w-[340px] xl:w-[380px] 2xl:w-[410px] px-2 xl:px-3 items-center justify-center flex-shrink-0">
          <TalkingAvatarPanel
            onAvatarThinking={handleAvatarThinking}
            onAvatarSpeakStart={handleAvatarSpeakStart}
            onAvatarStop={handleAvatarStop}
            onSwitchToTerminal={focusInput}
          />
        </div>

        {/* Vertical Divider */}
        <div className="w-px bg-gray-700 mx-1 xl:mx-2 hidden lg:block flex-shrink-0" />

        {/* Right Panel: Terminal */}
        <div className="flex-1 flex flex-col min-h-0 min-w-0">
          {/* Mobile Avatar View */}
          <div
            className={
              showMobileAvatar
                ? "lg:hidden flex-1 flex justify-center items-center animate-slide-down px-4 min-h-0 overflow-y-auto"
                : "hidden"
            }
          >
            <div className="w-full max-w-[360px] mx-auto">
              <TalkingAvatarPanel
                onAvatarThinking={handleAvatarThinking}
                onAvatarSpeakStart={handleAvatarSpeakStart}
                onAvatarStop={handleAvatarStop}
                onSwitchToTerminal={() => {
                  setShowMobileAvatar(false);
                  setTimeout(focusInput, 100);
                }}
              />
            </div>
          </div>

          {/* Mobile Toggle Button */}
          <div className="lg:hidden flex justify-center mb-2 flex-shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowMobileAvatar((prev) => !prev);
                setTimeout(focusInput, 100);
              }}
              className="text-red-400 hover:text-green-500 transition-colors text-xs flex items-center gap-1 py-1 cursor-pointer"
            >
              {showMobileAvatar ? "Try CLI ▲" : "Talk to Avatar ▼"}
            </button>
          </div>

          {/* Desktop Command Bar */}
          <div className="flex-shrink-0 hidden lg:block px-2">
            <p className="text-green-500 text-sm mb-1 px-4">
              help | who | work | tech | jobs | study | wins | ping | resume |
              ls | pwd | cls | hack | sudo
            </p>
            <hr className="border-gray-700 my-2" />
          </div>

          {/* Mobile Terminal Output (kept mounted via CSS hidden so history never re-animates) */}
          <div
            ref={mobileTerminalRef}
            className={
              showMobileAvatar
                ? "hidden"
                : "flex-1 overflow-y-auto px-4 min-h-0 text-xs sm:text-sm lg:hidden"
            }
          >
            {welcomeBlock}
            {historyOutput}
          </div>

          {/* Desktop Terminal Output */}
          <div
            ref={desktopTerminalRef}
            className="hidden lg:block flex-1 overflow-y-auto px-4 min-h-0 text-xs sm:text-sm"
          >
            {welcomeBlock}
            {historyOutput}
          </div>

          {/* Input Prompts */}
          {!isTyping && (
            <>
              {!showMobileAvatar && (
                <div className="flex lg:hidden pt-1 text-xs sm:text-sm flex-shrink-0 bg-black border-t border-gray-700 py-2 px-4">
                  <span className="text-cyan-400 flex-shrink-0">
                    bang@portfolio:~$
                  </span>
                  <div className="ml-2 flex-1 font-mono text-green-500 flex">
                    <input
                      ref={mobileInputRef}
                      type="text"
                      value={input}
                      onChange={(e) => {
                        setInput(e.target.value);
                        setCursorPos(e.target.selectionStart ?? 0);
                      }}
                      onKeyDown={handleKeyDown}
                      autoComplete="off"
                      className="absolute opacity-0 pointer-events-none"
                    />
                    <span>{input.substring(0, cursorPos)}</span>
                    <span className="cursor" />
                    <span>{input.substring(cursorPos)}</span>
                    {input === "" && cursorPos === 0 && (
                      <span className="text-gray-500">Type here...</span>
                    )}
                  </div>
                </div>
              )}

              <div className="hidden lg:flex pt-1 text-xs sm:text-sm flex-shrink-0 bg-black border-t border-gray-700 py-2 px-4">
                <span className="text-cyan-400 flex-shrink-0">
                  bang@portfolio:~$
                </span>
                <div className="ml-2 flex-1 font-mono text-green-500 flex">
                  <input
                    ref={desktopInputRef}
                    type="text"
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      setCursorPos(e.target.selectionStart ?? 0);
                    }}
                    onKeyDown={handleKeyDown}
                    autoComplete="off"
                    className="absolute opacity-0 pointer-events-none"
                  />
                  <span>{input.substring(0, cursorPos)}</span>
                  <span className="cursor" />
                  <span>{input.substring(cursorPos)}</span>
                  {input === "" && cursorPos === 0 && (
                    <span className="text-gray-500">Type here...</span>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <hr className="border-gray-700 border-t-2" />

      {/* Footer */}
      <div className="flex-shrink-0 bg-black">
        <div className="flex flex-col items-start gap-0.5 sm:flex-row sm:justify-between sm:items-center px-4 py-2 lg:py-3">
          <span className="order-2 sm:order-1 text-green-500 text-xs sm:text-sm">
            Terminal initialized [{initSeconds}]
          </span>
          <span className="order-1 sm:order-2 text-green-500 text-xs sm:text-sm">
            <LiveClock />
          </span>
        </div>
      </div>
    </div>
  );
}
