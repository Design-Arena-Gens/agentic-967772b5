# Sentinel Control Hub

Real-time chat and voice control interface that orchestrates local AI models (Ollama + LM Studio) and executes custom automations on your offline machine. Built with Next.js 14 and optimized for deployment on Vercel or local self-hosting.

## Features

- 🔄 Streaming chat loop with role-aware history
- 🎙️ Voice input (Web Speech API) and spoken responses (Speech Synthesis)
- 🧭 Live health diagnostics for Ollama + LM Studio backends
- 🧠 Rich model settings with persistence (temperature, top-p, endpoints, token caps)
- 🛠️ Automation tool registry that maps REST endpoints for local actions
- 🔐 Offline-first design—no third-party APIs required

## Prerequisites

- Node.js 18+
- Ollama or LM Studio running locally
- Optional: REST endpoints for task automation (custom scripts, local agents, etc.)

## Local Development

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Environment Variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Ollama daemon endpoint |
| `NEXT_PUBLIC_LM_STUDIO_BASE_URL` | `http://127.0.0.1:1234/v1` | LM Studio OpenAI-compatible endpoint |

## Automation Tools

Open the “Automation” drawer to register REST endpoints that trigger local actions (shell scripts, Python services, Home Assistant, etc.). Sentinel exposes them to the model through structured tool prompts. Responses returned by the endpoints are injected back into the conversation.

## Deployment

Build first to ensure the project compiles:

```bash
npm run build
```

Deploy to Vercel with the provided token and production URL:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-967772b5
```

Afterwards verify DNS propagation:

```bash
curl https://agentic-967772b5.vercel.app
```

## License

MIT © 2024 Sentinel Control Hub contributors
