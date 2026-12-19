import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Harsh Bang | Dev Portfolio",
  description:
    "AI/ML & Full-Stack Engineer (B.Tech CSE – Data Science) building LangGraph agents, hybrid RAG systems, and scalable apps with Python, FastAPI, Next.js & AWS.",
  authors: [{ name: "Harsh Bang" }],
  keywords: [
    "Harsh Bang",
    "AI/ML Engineer",
    "Data Science",
    "LangGraph",
    "RAG",
    "PyTorch",
    "FastAPI",
    "Next.js",
    "AWS",
    "Portfolio",
    "Terminal",
  ],
  creator: "Harsh Bang",
  robots: "index, follow",
  openGraph: {
    title: "Harsh Bang - AI/ML & Software Developer Portfolio",
    description:
      "Interactive terminal portfolio & voice-enabled AI avatar showcasing projects in GenAI, RAG, deep learning, and full-stack development.",
    siteName: "Harsh Bang Portfolio",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Harsh Bang - AI/ML & Software Developer Portfolio",
    description:
      "Interactive terminal portfolio & voice-enabled avatar showcasing GenAI, ML, and full-stack projects.",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-black text-white antialiased">{children}</body>
    </html>
  );
}
