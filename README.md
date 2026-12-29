<p align="center">
  <img src="public/logo.png" alt="JSON Compare Logo" width="88" height="88" />
</p>

<h1 align="center">JSON Compare</h1>

<p align="center">
  Compare two JSON payloads by entry, not merely by line.
</p>

## Why This Project Exists

Standard line-by-line diff tools fall apart when comparing real-world JSON payloads. Two API responses or config files can contain the exact same data while showing dozens of false differences simply because object keys were reordered or array items shifted position.

JSON Compare was built to solve that problem cleanly:

- **Entries over positions:** Toggle order-insensitive comparison to match object keys and array entries regardless of where they appear.
- **Fast on large files:** Parsing and diffing run inside a Web Worker with debounced input and paginated rendering, so large JSON payloads stay responsive.
- **Zero clutter:** Paste JSON or drop `.json` files directly in the browser with no sign-up, no server uploads, and no noise.

## Getting Started

```bash
yarn install
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

| Command      | Description                 |
| ------------ | --------------------------- |
| `yarn dev`   | Start the development server |
| `yarn build` | Build the production bundle |
| `yarn start` | Run the production server   |
