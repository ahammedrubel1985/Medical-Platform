---
name: Bangla font (SutonnyMJ vs Kalpurush)
description: Why the app uses Kalpurush, not SutonnyMJ, for Unicode Bangla text
---

# Bangla font: use Kalpurush, never SutonnyMJ

The rxmanager app stores and displays Bangla as **Unicode**. The font for Bangla
is **Kalpurush** (a free, open Ekushey/OmicronLab Unicode font), self-hosted at
`artifacts/rxmanager/public/fonts/Kalpurush.ttf` and wired via `@font-face` +
the `--app-font-sans` / `--app-font-serif` stacks in `src/index.css`.

**Why:** SutonnyMJ is a proprietary **ASCII/Bijoy** font — it maps Bangla shapes
onto Latin keyboard codepoints, so it physically cannot render Unicode Bangla
(it shows garbage). Uploading a real SutonnyMJ file would NOT fix anything for
Unicode text. Kalpurush is purpose-built to look like SutonnyMJ while being
Unicode-native, so it gives the requested SutonnyMJ look correctly.

**How to apply:** If a user asks for "SutonnyMJ", explain the ASCII-vs-Unicode
issue and use Kalpurush. Don't re-add a SutonnyMJ `@font-face` pointing at
missing files — that's what caused the recurring "Failed to decode downloaded
font" console errors.
