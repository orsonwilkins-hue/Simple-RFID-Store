# SimpleRFID Brand Guide (for the storefront)

> Source: copied from the "Website:Landing Page Builder" sibling project
> (`brand/brand-guide.md`) — the company's source-of-truth brand system, also used
> on the live landing pages. Apply this to the storefront for a consistent,
> professional, on-brand look.

## Colors (official 6-color palette + dark surfaces)

| Token | Hex | Usage |
|---|---|---|
| White | `#ffffff` | Text on dark, light elements |
| **Bright Blue** | `#0097f4` | **Primary** buttons, links, key highlights, icons |
| Blue hover | `#0077cc` | Primary button hover |
| Royal Blue (deep) | `#3858a6` | Depth, gradients, secondary accents |
| Light Blue | `#dde8f6` | Soft accents, subtle tints |
| **Green** | `#89da63` | Accents, stats, badges, success/proof, CTA-on-dark |
| Dark Charcoal | `#262626` | Alternate dark surface |
| **Deep Navy** | `#0d1117` | Preferred dark background (hero/header/footer) |
| Navy card | `#161b22` | Card surfaces on navy |
| Navy border | `#21262d` | Borders on navy |
| Muted text | `#6b7280` | Secondary text |
| Light section | `#f5f5f7` | Light section background |

Tailwind config used on the landing pages:
```
navy:  { DEFAULT: '#0d1117', card: '#161b22', border: '#21262d' }
blue:  { DEFAULT: '#0097f4', hover: '#0077cc', deep: '#3858a6', light: '#dde8f6' }
green: { DEFAULT: '#89da63' }
gray:  { muted: '#6b7280', light: '#f5f5f7' }
```

## Typography
- **Poppins** everywhere. Headings 600/700/800, body 400, labels 500.
- CDN: `https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap`

## Buttons
- **Primary:** blue bg `#0097f4` (hover `#0077cc`), white text, `rounded-lg`, `px-6 py-3`
- **Secondary:** transparent bg, blue border + text
- **CTA on dark:** green bg, dark text

## Logo
- Live logo URL: `https://assets.cdn.filesafe.space/2ztu8COPyUXvKrxfxzBR/media/67b8eca700fe9806e0dc23e1.png`
- White/light version on dark backgrounds; ≥16px padding.

## Signature visual flair (from landing pages)
- **Animated gradient "orbs"** — large blurred radial-gradient circles (blue/green/royal)
  drifting slowly behind dark sections (`filter: blur(80px)`, low opacity, slow keyframe drift).
- Glassmorphism (`backdrop-blur`), soft shadows, smooth `transition` on hover.

## Spacing & layout
- Section padding `py-20` desktop / `py-12` mobile · container `max-w-7xl mx-auto px-6`
- Cards `rounded-2xl` · element gaps `gap-8`/`gap-12`

## Voice & anti-AI copy rules
- Confident, specific, retail-language, short sentences. Avoid buzzwords
  (leverage/seamless/robust/cutting-edge/transforms). Lead with **accuracy**, then speed.
- Be specific not abstract; write to "you"; break the rule-of-three; end sentences on the key word.
