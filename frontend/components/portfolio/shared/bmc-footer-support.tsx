'use client'

import { useState } from 'react'
import { usePortfolioProfile } from '@/components/portfolio/shared/edition-context'
import type { EditionId } from '@/components/portfolio/shared/types'
import { cn } from '@/lib/utils'

interface BmcFooterSupportProps {
  edition?: EditionId | 'hub'
  variant?: 'plain-minimal' | 'editorial' | 'compact-hud'
  className?: string
}

// Official @buymeacoffee Giphy animated WebP stickers (from https://giphy.com/buymeacoffee)
const STYLE_GIPHY_STICKERS: Partial<Record<EditionId | 'hub', { url: string; alt: string }>> = {
  'washi-kanji': {
    url: 'https://media.giphy.com/media/OKzddgzQfmmAFSmQyM/100w.webp',
    alt: 'Buy Me a Coffee animated cup sticker',
  },
  'yoru-kanji': {
    url: 'https://media.giphy.com/media/wQalJEIkSWUaVTXHHB/100w.webp',
    alt: 'Buy Me a Coffee animated support sticker',
  },
  'emerald-forest': {
    url: 'https://media.giphy.com/media/wQalJEIkSWUaVTXHHB/100w.webp',
    alt: 'Buy Me a Coffee animated support sticker',
  },
  'solenne-glacier': {
    url: 'https://media.giphy.com/media/OKzddgzQfmmAFSmQyM/100w.webp',
    alt: 'Buy Me a Coffee animated cup sticker',
  },
  'swiss-vermilion': {
    url: 'https://media.giphy.com/media/o7RZbs4KAA6tvM4H6j/100w.webp',
    alt: 'Buy Me a Coffee support button sticker',
  },
  'terracotta-atelier': {
    url: 'https://media.giphy.com/media/OKzddgzQfmmAFSmQyM/100w.webp',
    alt: 'Buy Me a Coffee animated cup sticker',
  },
  'geminisland-voxel': {
    url: 'https://media.giphy.com/media/7ssLleBvWvESbx0BuG/100w.webp',
    alt: 'Buy Me a Coffee playful sticker',
  },
  'gamepad-console': {
    url: 'https://media.giphy.com/media/7ssLleBvWvESbx0BuG/100w.webp',
    alt: 'Buy Me a Coffee playful sticker',
  },
  'table-workbench': {
    url: 'https://media.giphy.com/media/OKzddgzQfmmAFSmQyM/100w.webp',
    alt: 'Buy Me a Coffee cup sticker',
  },
  'flip-tile-wall': {
    url: 'https://media.giphy.com/media/o7RZbs4KAA6tvM4H6j/100w.webp',
    alt: 'Buy Me a Coffee pop sticker',
  },
  'light-table-canvas': {
    url: 'https://media.giphy.com/media/wQalJEIkSWUaVTXHHB/100w.webp',
    alt: 'Buy Me a Coffee animated sticker',
  },
  hub: {
    url: 'https://media.giphy.com/media/OKzddgzQfmmAFSmQyM/100w.webp',
    alt: 'Buy Me a Coffee animated cup sticker',
  },
}

const EDITION_STYLES: Record<
  EditionId | 'hub',
  {
    wrapper: string
    button: string
    message: string
    qrToggle: string
    qrBox: string
  }
> = {
  'plain-minimal': {
    wrapper: '',
    button: 'text-[#0055CC] underline underline-offset-2 hover:text-[#003388]',
    message: 'text-[#444444]',
    qrToggle: 'font-mono text-xs text-[#0055CC] underline underline-offset-2 hover:text-[#003388]',
    qrBox: 'border border-[#D4D4D4] bg-[#FFFFFF] text-[#111111]',
  },
  'washi-kanji': {
    wrapper: 'border border-[#D9D1C1] bg-[#FDFBF7] text-[#151413] rounded-xl',
    button: 'border border-[#151413] bg-[#151413] text-[#FDFBF7] hover:bg-[#A42A22] hover:border-[#A42A22] rounded-full',
    message: 'text-[#57534E]',
    qrToggle: 'border border-[#D9D1C1] bg-[#F6F3EC] text-[#151413] hover:border-[#151413] rounded-full',
    qrBox: 'border border-[#D9D1C1] bg-[#FDFBF7] text-[#151413] rounded-xl shadow-sm',
  },
  'yoru-kanji': {
    wrapper: 'border border-[#1E2D4F] bg-[#111A30] text-[#F5F2EB] rounded-xl',
    button: 'border border-[#D9AE5F]/60 bg-[#D9AE5F] text-[#0A101F] hover:brightness-110 rounded-full',
    message: 'text-[#98A7C4]',
    qrToggle: 'border border-[#1E2D4F] bg-[#0A101F] text-[#D9AE5F] hover:border-[#D9AE5F]/60 rounded-full',
    qrBox: 'border border-[#D9AE5F]/40 bg-[#0A101F] text-[#F5F2EB] rounded-xl shadow-lg',
  },
  'emerald-forest': {
    wrapper: 'border border-[#21453A] bg-[#11251F] text-[#ECFDF5] rounded-xl',
    button: 'border border-[#34D399]/60 bg-[#34D399] text-[#071712] hover:brightness-110 rounded-full',
    message: 'text-[#A7C7BA]',
    qrToggle: 'border border-[#21453A] bg-[#0B1915] text-[#6EE7B7] hover:border-[#34D399] rounded-full',
    qrBox: 'border border-[#21453A] bg-[#0B1915] text-[#ECFDF5] rounded-xl shadow-lg',
  },
  'solenne-glacier': {
    wrapper: 'border border-[#C3D4EA] bg-[#FFFFFF] text-[#0B1F3A] rounded-xl',
    button: 'border border-[#1D4ED8] bg-[#1D4ED8] text-[#FFFFFF] hover:bg-[#0B1F3A] hover:border-[#0B1F3A] rounded-full',
    message: 'text-[#3B5374]',
    qrToggle: 'border border-[#C3D4EA] bg-[#E8F0FA] text-[#0B1F3A] hover:border-[#1D4ED8] rounded-full',
    qrBox: 'border border-[#C3D4EA] bg-[#FFFFFF] text-[#0B1F3A] rounded-xl shadow-md',
  },
  'swiss-vermilion': {
    wrapper: 'border border-[#181818] bg-[#F7F6F2] text-[#111111] rounded-none',
    button: 'border border-[#111111] bg-[#111111] text-[#FFFFFF] hover:bg-[#C9331D] hover:border-[#C9331D] rounded-none font-mono uppercase',
    message: 'text-[#4A4A46] font-mono',
    qrToggle: 'border border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] rounded-none font-mono uppercase',
    qrBox: 'border border-[#111111] bg-[#FFFFFF] text-[#111111] rounded-none',
  },
  'terracotta-atelier': {
    wrapper: 'border border-[#CFC3AE] bg-[#FAF6EF] text-[#1F1713] rounded-xl',
    button: 'border border-[#7A2842] bg-[#7A2842] text-[#FAF6EF] hover:bg-[#1F1713] hover:border-[#1F1713] rounded-full',
    message: 'text-[#5C4D43]',
    qrToggle: 'border border-[#CFC3AE] bg-[#EFE8DC] text-[#1F1713] hover:border-[#7A2842] rounded-full',
    qrBox: 'border border-[#CFC3AE] bg-[#FAF6EF] text-[#1F1713] rounded-xl shadow-sm',
  },
  'geminisland-voxel': {
    wrapper: 'border border-white/20 bg-[#0B1220]/85 text-slate-100 rounded-full backdrop-blur-md',
    button: 'bg-[#FFDD00] text-[#111111] hover:brightness-105 rounded-full font-bold',
    message: 'text-slate-300',
    qrToggle: 'border border-white/20 bg-white/10 text-slate-100 hover:bg-white/20 rounded-full',
    qrBox: 'border border-white/20 bg-[#0B1220] text-slate-100 rounded-xl shadow-xl',
  },
  'gamepad-console': {
    wrapper: 'border border-[#263244] bg-[#0C121C] text-[#F1F5F9] rounded-md',
    button: 'bg-[#38F28D]/15 border border-[#38F28D]/50 text-[#38F28D] hover:bg-[#38F28D] hover:text-[#09110D] rounded font-mono',
    message: 'text-[#94A3B8]',
    qrToggle: 'border border-[#263244] text-[#94A3B8] hover:text-[#38F28D] rounded font-mono',
    qrBox: 'border border-[#38F28D]/40 bg-[#0B1017] text-[#F1F5F9] rounded-lg shadow-xl',
  },
  'table-workbench': {
    wrapper: 'border border-[#CBD5E1] bg-white text-[#0F172A] rounded',
    button: 'border border-[#1D4ED8]/30 bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white rounded font-mono',
    message: 'text-[#475569]',
    qrToggle: 'border border-[#CBD5E1] bg-[#F8FAFC] text-[#334155] hover:border-[#1D4ED8] rounded font-mono',
    qrBox: 'border border-[#CBD5E1] bg-white text-[#0F172A] rounded shadow-lg',
  },
  'flip-tile-wall': {
    wrapper: 'border-2 border-[#111111] bg-[#FFE14D] text-[#111111] rounded-none',
    button: 'border-2 border-[#111111] bg-[#111111] text-[#FFE14D] hover:bg-[#38D878] hover:text-[#111111] rounded-none font-mono font-black uppercase',
    message: 'text-[#111111] font-mono',
    qrToggle: 'border-2 border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#111111] hover:text-[#FFFFFF] rounded-none font-mono font-black uppercase',
    qrBox: 'border-2 border-[#111111] bg-[#FFFFFF] text-[#111111] rounded-none shadow-[4px_4px_0_#111111]',
  },
  'light-table-canvas': {
    wrapper: 'border border-[#26374B] bg-[#0D1622]/90 text-[#E2E8F0] rounded-lg backdrop-blur-md',
    button: 'border border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8] hover:bg-[#38BDF8] hover:text-[#081018] rounded font-mono',
    message: 'text-[#8CA2B8]',
    qrToggle: 'border border-[#26374B] bg-[#121C28] text-[#8CA2B8] hover:text-[#38BDF8] rounded font-mono',
    qrBox: 'border border-[#38BDF8]/40 bg-[#0D1622] text-[#E2E8F0] rounded-lg shadow-xl',
  },
  hub: {
    wrapper: 'border border-[#DFDCD4] bg-[#FFFFFF] text-[#121211] rounded-xl',
    button: 'border border-[#121211] bg-[#121211] text-[#FFFFFF] hover:bg-[#2A2926] rounded-full',
    message: 'text-[#52504A]',
    qrToggle: 'border border-[#D4D1C8] bg-[#F8F8F6] text-[#121211] hover:bg-[#ECEAE3] rounded-full',
    qrBox: 'border border-[#DFDCD4] bg-[#FFFFFF] text-[#121211] rounded-xl shadow-md',
  },
}

export function BmcFooterSupport({
  edition = 'plain-minimal',
  variant,
  className,
}: BmcFooterSupportProps) {
  const profile = usePortfolioProfile()
  const [qrOpen, setQrOpen] = useState(false)
  const [stickerFailed, setStickerFailed] = useState(false)

  const bmcUrl = profile.bmc_url?.trim()
  if (!bmcUrl) return null

  const label = profile.bmc_button_text?.trim() || 'Buy me a book'
  const emoji = profile.bmc_emoji?.trim() || '📖'
  const message = profile.bmc_message?.trim() || 'Thank you. Please consider supporting me.'
  const styles = EDITION_STYLES[edition] ?? EDITION_STYLES['plain-minimal']
  const resolvedVariant =
    variant ??
    (edition === 'plain-minimal'
      ? 'plain-minimal'
      : edition === 'geminisland-voxel' ||
          edition === 'gamepad-console' ||
          edition === 'table-workbench' ||
          edition === 'flip-tile-wall' ||
          edition === 'light-table-canvas'
        ? 'compact-hud'
        : 'editorial')

  const giphySticker = STYLE_GIPHY_STICKERS[edition]

  // 1. PURE BLANK HTML (Edition 12) — zero external scripts, zero GIFs on initial paint
  if (resolvedVariant === 'plain-minimal') {
    return (
      <div
        data-bmc-footer="plain-minimal"
        className={cn('inline-flex flex-wrap items-center gap-x-2.5 gap-y-1', className)}
      >
        <a
          href={bmcUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn('inline-flex items-center gap-1 text-sm', styles.button)}
        >
          <span aria-hidden="true">{emoji}</span>
          <span>{label}</span>
        </a>
        <button
          type="button"
          onClick={() => setQrOpen((v) => !v)}
          aria-expanded={qrOpen}
          className={cn('cursor-pointer bg-transparent p-0', styles.qrToggle)}
        >
          {qrOpen ? '[hide qr]' : '[qr]'}
        </button>

        {qrOpen && (
          <div className={cn('mt-2 flex w-full items-center gap-3 p-3 text-xs', styles.qrBox)}>
            <img
              src="/bmc/bmc-qr.webp"
              alt="Buy Me a Coffee QR code for elhoceyne"
              width={88}
              height={88}
              loading="lazy"
              decoding="async"
              className="h-[88px] w-[88px] shrink-0 border border-[#E5E5E5] bg-white"
            />
            <div className="space-y-1">
              <div className="font-semibold text-[#111111]">
                {emoji} {label}
              </div>
              <p className="text-xs text-[#444444]">{message}</p>
              <a
                href={bmcUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-[#0055CC] underline underline-offset-2"
              >
                {bmcUrl.replace(/^https?:\/\/(www\.)?/, '')} ↗
              </a>
            </div>
          </div>
        )}
      </div>
    )
  }

  // 2. COMPACT FOOTER HUD (Zero-scroll 100vh editions: 07, 08, 09, 10, 11)
  if (resolvedVariant === 'compact-hud') {
    return (
      <div
        data-bmc-footer="compact-hud"
        className={cn('relative inline-flex items-center gap-1.5', className)}
      >
        <a
          href={bmcUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={message}
          className={cn(
            'inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap transition',
            styles.button,
          )}
        >
          {giphySticker && !stickerFailed ? (
            <img
              src={giphySticker.url}
              alt=""
              width={16}
              height={16}
              loading="lazy"
              decoding="async"
              onError={() => setStickerFailed(true)}
              className="h-4 w-4 shrink-0 object-contain"
            />
          ) : (
            <img
              src="/bmc/bmc-logo.svg"
              alt=""
              width={12}
              height={16}
              loading="lazy"
              decoding="async"
              className="h-3.5 w-3 shrink-0 object-contain"
            />
          )}
          <span>
            {emoji} {label}
          </span>
        </a>
        <button
          type="button"
          onClick={() => setQrOpen((v) => !v)}
          aria-expanded={qrOpen}
          aria-label="Toggle Buy Me a Coffee QR code"
          className={cn('cursor-pointer px-1.5 py-0.5 text-[9.5px] transition', styles.qrToggle)}
        >
          QR
        </button>

        {qrOpen && (
          <div
            className={cn(
              'absolute right-0 bottom-full z-50 mb-2 flex w-56 items-center gap-2.5 p-2.5 text-left text-[11px]',
              styles.qrBox,
            )}
          >
            <img
              src="/bmc/bmc-qr.webp"
              alt="Buy Me a Coffee QR code"
              width={72}
              height={72}
              loading="lazy"
              decoding="async"
              className="h-[72px] w-[72px] shrink-0 rounded bg-white p-0.5"
            />
            <div className="min-w-0 space-y-1">
              <div className="font-semibold leading-tight">
                {emoji} {label}
              </div>
              <p className="text-[10px] leading-snug opacity-80">{message}</p>
            </div>
          </div>
        )}
      </div>
    )
  }

  // 3. EDITORIAL BLENDED FOOTER STRIP (Editions 01..06, /bio, /blogs, Review Hub)
  return (
    <div
      data-bmc-footer="editorial"
      className={cn(
        'relative flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5',
        styles.wrapper,
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {giphySticker && !stickerFailed ? (
          <img
            src={giphySticker.url}
            alt={giphySticker.alt}
            width={34}
            height={34}
            loading="lazy"
            decoding="async"
            onError={() => setStickerFailed(true)}
            className="h-8 w-8 shrink-0 object-contain"
          />
        ) : (
          <img
            src="/bmc/bmc-logo.svg"
            alt="Buy Me a Coffee"
            width={22}
            height={32}
            loading="lazy"
            decoding="async"
            className="h-7 w-5 shrink-0 object-contain"
          />
        )}
        <div className="min-w-0">
          <div className="text-xs font-semibold leading-tight">
            {emoji} {label}
          </div>
          <div className={cn('truncate text-[11px] leading-snug', styles.message)}>{message}</div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <a
          href={bmcUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'inline-flex h-8 items-center gap-1.5 px-3 text-xs font-semibold transition',
            styles.button,
          )}
        >
          <span aria-hidden="true">{emoji}</span>
          <span>{label}</span>
        </a>
        <button
          type="button"
          onClick={() => setQrOpen((v) => !v)}
          aria-expanded={qrOpen}
          className={cn(
            'inline-flex h-8 cursor-pointer items-center px-2.5 text-[11px] font-medium transition',
            styles.qrToggle,
          )}
        >
          {qrOpen ? 'Close QR' : 'QR'}
        </button>
      </div>

      {qrOpen && (
        <div
          className={cn(
            'mt-1 flex w-full items-center gap-3 border-t border-current/15 pt-2.5 text-xs',
          )}
        >
          <img
            src="/bmc/bmc-qr.webp"
            alt="Buy Me a Coffee QR code for elhoceyne"
            width={88}
            height={88}
            loading="lazy"
            decoding="async"
            className="h-[88px] w-[88px] shrink-0 rounded bg-white p-1"
          />
          <div className="space-y-1">
            <div className="font-semibold">Scan to support ({label})</div>
            <p className={cn('text-[11px]', styles.message)}>{message}</p>
            <a
              href={bmcUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[11px] underline underline-offset-2"
            >
              {bmcUrl}
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
