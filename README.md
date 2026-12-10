# SkateBuddy

> **A mobile-first, parent-child inline skating AI coach** combining a 4-week zero-to-street curriculum, offline Canvas 2D motion demonstrations, proactive dual-role voice coaching, and a hybrid **MediaPipe + Gemini Live** real-time camera analyzer.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite PWA](https://img.shields.io/badge/PWA-Offline%20Ready-5A0FC8)](https://vite-pwa-org.netlify.app/)

---

## Why SkateBuddy?

Teaching a child to inline skate outdoors has two classic pain points:
1. **Learners can't stare at a phone screen** while balancing on wheels — looking down breaks posture and causes falls.
2. **Parents don't know how to spot safely** — pulling a child's wrists or grabbing their shirt from behind often makes falls worse.

**SkateBuddy** solves both with a native-feeling mobile app designed for parks and plazas:
- **Dual-Role Coach (Child + Parent)**: Every step gives separate, actionable cues for the **Learner** and the **Parent Helper**.
- **Proactive Streaming Voice Coach**: Automatically speaks full, segmented guidance whenever you enter a page, step, or module — no need to tap to read. Works with **Gemini Live** (natural native audio) or seamlessly falls back to offline Web Speech TTS.
- **Hybrid MediaPipe + Gemini Live Camera**: Parents point the phone's **rear camera** at the child. Local **MediaPipe Pose** (30 fps) draws the skeleton and measures knee bend, torso lean, and arm balance, while **Gemini Live** receives periodic video frames (1 frame / 2.5s) to give real-time spoken feedback on posture and parent spotting.
- **Bilingual (English & Chinese)**: Defaults to English (`en`) with one-tap switching to Chinese (`zh`).

---

## Architecture

```mermaid
flowchart LR
    Cam["Rear Camera (Parent)"] --> MP["MediaPipe Pose (Local 30fps)"]
    Cam -->|1 frame / 2.5s JPEG| GL["Gemini Live WebSocket"]
    MP -->|Knee / Torso / Arm Angles| Eval["Pose Evaluator"]
    Eval -->|Metrics Summary| GL
    Eval -->|Offline Fallback| TTS["Web Speech TTS"]
    GL -->|24kHz PCM Audio| Audio["AudioContext Queue"]
    Script["Segmented Page Scripts"] -->|Pipelined Prefetch| GL
    Script -->|Offline Fallback| TTS
```

---

## Key Features

- **4-Week, 12-Lesson Progressive Curriculum**: Structured from grass/carpet balance to outdoor street skating.
- **4-Step Guided Session Flow**: `Prep` → `Learn` (module-by-module with auto check-in on timer completion) → `Cooldown` → `Review`.
- **16 Custom Canvas 2D Technique Animations**: Interactive top-down and side-view animations with `0.5x` slow-motion and clickable step locking.
- **Floating Coach Orb & Two-Tier Action Dock**: Right-edge floating coach orb shows live speaking status and lets you pause/replay anytime; bottom two-tier dock combines context-aware timers with thumb-friendly navigation.
- **Bring Your Own Key (BYOK) Privacy**: Your Google AI Studio API key is stored strictly in `localStorage` on your device and connects directly to Google's WebSocket endpoint.
- **PWA Offline Support**: Installable on iOS/Android home screens; animations, timers, checklists, and notes work without internet.

---

## 4-Week Curriculum Overview

| Week | Focus | Lessons |
| :--- | :--- | :--- |
| **Week 1** | Overcoming Fear & Balance | L1: Standing, Low Stance & Safe Falling (5 Modules) · L2: Hard Ground & Penguin Walk · L3: Lemon / Sculling |
| **Week 2** | Stride Power & Heel Braking | L4: Push & Glide · L5: Heel Brake (Core Safety Skill) · L6: Alternating Glide + Random Stop |
| **Week 3** | Turning & One-Foot Control | L7: Scissor Stance & Basic Turns · L8: One-Foot Glide · L9: S-Turns & Plow Stop |
| **Week 4** | Advanced Braking & Street | L10: T-Stop · L11: Slalom & Crossing Cracks · L12: Free Skate Graduation |

---

## Getting Started

### Prerequisites
- Node.js `>= 18`
- npm `>= 9`

### Local Development

```bash
git clone https://github.com/your-username/skate-buddy.git
cd skate-buddy
npm install
npm run dev
```

To preview on your **mobile phone over local Wi-Fi**:

```bash
npm run dev -- --host
```

Then open `http://<YOUR_MAC_OR_PC_IP>:5173` on your phone.

> **Important for Mobile Camera (`AI Lens`)**: Mobile browsers (iOS Safari / Android Chrome) require **HTTPS** (or `localhost`) to access `navigator.mediaDevices.getUserMedia`. For outdoor use with the rear camera, deploy the `dist/` build to Vercel, Cloudflare Pages, Netlify, or GitHub Pages.

### Production Build

```bash
npm run build
npm run preview
```

---

## Setting Up Gemini Live (Optional)

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and create an API key.
2. In **SkateBuddy**, enter the key during onboarding or via **Profile → Gemini Live Coach Binding**.
3. Tap **Test Connection & Save**. The key stays strictly in your browser's `localStorage`.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4
- **AI & Vision**: `@mediapipe/tasks-vision` (PoseLandmarker), Gemini Live API (`BidiGenerateContent` WebSocket, `models/gemini-4-live`)
- **Audio**: Web Audio API (24kHz PCM streaming playback), Web Speech API (`speechSynthesis` offline fallback)
- **Offline / PWA**: `vite-plugin-pwa` (Workbox)
- **Icons**: `lucide-react`

---

## License

This project is licensed under the [MIT License](LICENSE).
