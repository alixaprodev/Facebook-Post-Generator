# Viral Post Generator

A simple web app to create shareable “viral-style” social posts with custom text, images, and watermarks. Built with React, TypeScript, Vite, and Tailwind CSS.

### Example output

![Sample post](public/sample%20post.png)

## Features

- Custom quote/text with font, size, color, and alignment
- Main image and avatar image (upload or use sample)
- Highlight/emphasis styling
- Footer watermark with social handle and icons (Twitter, Instagram, LinkedIn, GitHub, YouTube)
- Optional date/header
- Export as PNG

## Getting started

### Prerequisites

- Node.js 18+

### Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Build for production

```bash
npm run build
npm run preview
```

## Sample image

The app uses a **sample image** for the main post and avatar by default. You can use the one included or your own.

**Where to put your sample image**

- **Path:** `public/coding/sample.png`
- Replace the existing file at that path with your own image, or add a new image there and (optionally) point the default in `src/App.tsx` to it (e.g. `image: '/coding/sample.png'`).

The repo includes a sample at `public/coding/sample.png` that you can keep, replace, or use as a reference. Any image you place there will be used as the default until the user uploads a different one in the app.

## License

MIT — see [LICENSE](LICENSE).
