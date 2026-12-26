import "./globals.css";
import Link from "next/link";
import Image from "next/image";
import { assetUrl } from "@/lib/quiz";
import type { Metadata } from "next";

const siteUrl = "https://miso-eg.github.io/gift-coin-game/";
const thumbnailUrl = `${siteUrl}images/gift-coin-quiz-ogp-v2.png`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: siteUrl,
    siteName: "GIFT COIN QUIZ",
    title: "GIFT COIN QUIZ",
    description: "配信ギフトのコイン数を当てるクイズゲーム。",
    images: [{ url: thumbnailUrl, width: 1200, height: 630, alt: "GIFT COIN QUIZ — コインを持って考えるうさぎ" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "GIFT COIN QUIZ",
    description: "配信ギフトのコイン数を当てるクイズゲーム。",
    images: [thumbnailUrl],
  },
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
              <Image src={assetUrl("/quiz-icon.svg")} alt="" aria-hidden="true" width={34} height={34} unoptimized className="brand-icon" />
              <span>GIFT COIN QUIZ.</span>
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
