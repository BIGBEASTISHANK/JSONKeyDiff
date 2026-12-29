# JSON Compare

A Next.js web application for comparing, diffing, and inspecting JSON payloads.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **UI:** React 19, Tailwind CSS v4
- **Language:** TypeScript

## Project Structure

```text
├── public/
│   └── favicon.ico
├── src/
│   ├── app/
│   │   ├── layout.tsx      # Root layout, fonts, and metadata
│   │   └── page.tsx        # Thin route entry point importing page components
│   ├── components/
│   │   └── HomePage.tsx    # Main page component
│   └── styles/
│       └── global.css      # Global stylesheet
└── package.json
```

### Conventions

- Global styles live in `src/styles/global.css`.
- Static assets (including `favicon.ico`) live in `public/`.
- Route files under `src/app/**/page.tsx` only import and render components from `src/components/`—no business logic or inline UI lives in `page.tsx`.

## Getting Started

Install dependencies and start the development server:

```bash
yarn install
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

| Command      | Description                     |
| ------------ | ------------------------------- |
| `yarn dev`   | Start the development server    |
| `yarn build` | Build the production bundle     |
| `yarn start` | Run the production server       |
