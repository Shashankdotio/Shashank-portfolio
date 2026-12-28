# Portfolio-website

My personal portfolio: a small, living, Minecraft-inspired cherry blossom garden
built with React and Three.js. Open a chest to read about me, my skills,
experience and projects, or check the mailbox for my resume.

Live: https://shashank-kamble.vercel.app

---

## Tech Stack

- React  
- Vite  
- Three.js (via @react-three/fiber)  
- Vercel (deployment)

---

## What’s Inside

- One 3D scene with textures, terrain and trees all generated in code
- Four treasure chests, a resume mailbox and a contact sign
- A hotbar for getting straight to any section, plus shareable links like `/#projects`
- A Recruiter View: the whole profile on one plain page, no exploring needed
- Keyboard, touch and screen reader support, and a still-image fallback without WebGL
- Moonlight and lantern shadows, light shafts, ambient occlusion, bloom and ACES
  grading, with a live reflection in the pond
- Three quality presets that change rendering cost only: every visitor sees the
  same garden, plants, light and fog. Support for reduced motion
- A loading screen driven by real work (asset loading, shader compilation, shadow
  baking) that measures the GPU and settles the sharpest resolution it can hold.
  Resolution never changes after that

### Where things live

| To change | Edit |
| --- | --- |
| Portfolio content | `src/constants/data.js` |
| Panel layout / look | `src/components/panels/`, `src/styles/panel.css` |
| Camera and object positions per screen shape | `src/world/layouts.js` |
| Terrain, trees, plants, lanterns | `src/world/gardenData.js` |
| Colours, light and surfaces | `src/world/materials.js` |
| Exposure and colour grade | `src/world/grade.js` |
| Occlusion, light shafts, bloom | `src/world/post.js` |
| Quality presets | `src/lib/quality.js` |
| Loading steps and order | `src/lib/loading.js`, `src/world/boot.js` |
| Loading screen look | `src/components/ui/Loader.jsx`, `src/styles/loader.css` |
| Out-of-focus foreground | `src/world/Foreground.jsx` |
| Credits sign wording | `credits` in `src/constants/data.js` |
| Recruiter View (`/#recruiter`) | `recruiterData` in `src/constants/data.js`, `src/components/recruiter/`, `src/styles/recruiter.css` |
| Music, sound effects and volumes | `src/lib/audio.js` (recordings in `src/audio/`) |
| Chest lid sound timing | `src/world/objects/lid.js` |

Add `?quality=low`, `medium` or `high` to the URL to pick a preset, or `?no3d` to
see the fallback.

---

## Run Locally

Clone the repository:

```bash
git clone https://github.com/Shashankdotio/portfolio97.git
cd portfolio97
```

Install dependencies:

```bash
npm install
```

Start development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

---

<h2 align="center">📬 Doubts? Let's Connect</h2>

<p align="center">
  <a href="https://www.linkedin.com/in/shashankkamble97">
    <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" />
  </a>
  <a href="mailto:shashankvsdb@gmail.com">
    <img src="https://img.shields.io/badge/Email-111111?style=for-the-badge&logo=gmail&logoColor=white" />
  </a>
  <a href="https://github.com/Shashankdotio">
    <img src="https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white" />
  </a>
</p>
