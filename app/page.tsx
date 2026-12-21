"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { platforms, getPlatform } from "@/data/platforms";
import { assetUrl, difficulties, readSettings, selectPreviewGifts, settingsQuery } from "@/lib/quiz";
import type { Difficulty } from "@/lib/quiz";
import { GiftImage } from "@/components/quiz-ui";

export default function Home() {
  const [platformId, setPlatformId] = useState(platforms[0].id);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const platform = getPlatform(platformId);
  const settings = readSettings(new URLSearchParams({ difficulty }), platform);
  const heroGifts = selectPreviewGifts(platform.gifts);

  return (
    <main className="page-shell home-page">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">
            そのギフト、
            <br />
            <span>いくら</span>でしょう？
          </h1>
        </div>
        <div className="hero-art" aria-hidden="true">
          {heroGifts.map((gift, index) => (
            <div className={`floating-gift gift-${index}`} key={gift.id}>
              <GiftImage gift={gift} size={104} />
              <span>{index === 1 ? "???" : `${gift.value.toLocaleString()} ${platform.unit}`}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="home-controls">
      <section className="platform-section" aria-labelledby="platform-heading">
        <div className="section-heading">
          <div>
            <h2 id="platform-heading">ギフト設定</h2>
          </div>
        </div>
        <div className="platform-list">
          {platforms.map((item) => (
            <button
              type="button"
              className={`platform-option ${item.id === platformId ? "selected" : ""}`}
              key={item.id}
              aria-pressed={item.id === platformId}
              onClick={() => {
                setPlatformId(item.id);
              }}
            >
              <Image src={assetUrl(item.iconUrl)} alt="" aria-hidden="true" width={45} height={45} unoptimized className="platform-icon platform-icon-image" />
              <span>
                <strong>{item.name}</strong>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section
        id="setup"
        className="setup-section"
        aria-labelledby="setup-heading"
      >
        <div className="section-heading">
          <div>
            <h2 id="setup-heading">難易度選択</h2>
          </div>
        </div>
        <div className="difficulty-layout">
          <div className="difficulty-options" aria-label="難易度">
            {difficulties.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={difficulty === item.id}
                onClick={() => setDifficulty(item.id)}
                className={`difficulty-launch ${difficulty === item.id ? "selected" : ""}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="difficulty-start">
            <Link href={`/game?${settingsQuery(settings)}`} className="button button-dark">ゲームをはじめる</Link>
          </div>
        </div>
      </section>

      </div>
    </main>
  );
}
