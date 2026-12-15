import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Atoms Lite // AI 多智能体赛马应用工厂",
  description:
    "输入一句话想法，产品研究员、双路并发研发工程师与质检评审官协同赛马，实时生成可交互、可持久化的网页应用。",
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("atoms-lite-theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas text-ink antialiased transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
