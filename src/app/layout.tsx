import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Atoms Lite // AI 多智能体赛马应用工厂",
  description:
    "输入一句话想法，产品研究员、双路并发研发工程师与质检评审官协同赛马，实时生成可交互、可持久化的网页应用。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-canvas text-slate-200 antialiased">
        {children}
      </body>
    </html>
  );
}
