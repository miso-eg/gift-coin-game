import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "GIFT COIN QUIZ | ギフトコイン当てゲーム",
  description:
    "配信ギフトの価値を当てるクイズゲーム。4択・自由入力で、ギフトのコイン数を当てよう。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>
        <a className="skip-link" href="#main-content">
          コンテンツへ移動
        </a>
        <div className="app-layout">
          <header className="site-header">
            <Link href="/" className="brand" aria-label="GIFT COIN QUIZ トップ">
              <span className="brand-mark" aria-hidden="true">
                ✳
              </span>
              <span>
                GIFT COIN<span className="brand-light">QUIZ</span>
                <span className="brand-dot">.</span>
              </span>
            </Link>
          </header>
          <div id="main-content" className="app-main">
            {children}
          </div>
          <footer className="site-footer">
            <div>
              <span className="footer-brand">GIFT COIN QUIZ.</span>
            </div>
            <p>
              作成：みそ🎨🐾 @miso_eg
              <br />
              <span>各配信サービスの非公式ファンゲームです。</span>
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
