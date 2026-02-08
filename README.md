# Echo - Personal AI Work Assistant

An AI-powered personal work assistant with **persistent memory** that remembers all your conversations and preferences. Built with React and Express.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-blue)
![React](https://img.shields.io/badge/React-18.3.1-blue)
![Express](https://img.shields.io/badge/Express-5.0.1-green)

## Features

- 🧠 **Long-Term Memory** - Echo remembers everything: conversations, preferences, and facts
- 🤖 **AI-Powered** - Google Gemini 2.5 Flash for intelligent, contextual responses
- 💬 **Persistent Chat** - SQLite database keeps all messages across restarts
- 📧 **Email Generation** - Create professional emails (daily reports, replies, follow-ups)
- 📱 **Mobile-Friendly** - Responsive design with touch-friendly UI
- 🔐 **JWT Authentication** - Secure password-based login with token expiry
- 🌓 **Dark/Light Theme** - Professional workspace aesthetic

## Tech Stack

### Frontend

- **React 18** + TypeScript
- **Vite** - Fast build tool
- **Tailwind CSS** + shadcn/ui components
- **TanStack React Query** - Server state management

### Backend

- **Express.js 5** + TypeScript
- **Google Gemini AI** - AI assistant
- **SQLite (sql.js)** - Persistent storage
- **JWT + bcrypt** - Authentication

## Quick Start

1. **Clone and install**

   ```bash
   git clone https://github.com/GovardhaneNitin/echo.git
   cd echo
   npm install
   ```

2. **Configure environment**

   Create `.env` file:

   ```env
   GEMINI_API_KEY=your_google_gemini_api_key
   ECHO_PASSWORD=your_password
   JWT_SECRET=your_secret_key
   ```

3. **Run development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:5000`

## Environment Variables

| Variable         | Description           | Required |
| ---------------- | --------------------- | -------- |
| `GEMINI_API_KEY` | Google Gemini API key | ✅       |
| `ECHO_PASSWORD`  | Login password        | ✅       |
| `JWT_SECRET`     | Token signing secret  | Optional |

Get a Gemini API key at [Google AI Studio](https://makersuite.google.com/app/apikey)

## Project Structure

```
echo/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # UI components
│   │   ├── pages/         # Route pages
│   │   └── lib/           # Utilities
│   └── public/            # Static assets
├── server/                 # Express backend
│   ├── auth.ts            # JWT authentication
│   ├── gemini.ts          # AI integration
│   ├── memory.ts          # Long-term memory system
│   ├── routes.ts          # API endpoints
│   └── sqlite-storage.ts  # Database storage
├── shared/                 # Shared types (Zod schemas)
├── data/                   # Persistent storage
│   ├── echo.db            # SQLite database
│   └── memory/            # AI memory files
└── package.json
```

## Memory System

Echo uses a Clawdbot-inspired memory system:

- **Daily Logs** - Conversations saved to `data/memory/logs/`
- **Long-Term Memory** - Key facts in `data/memory/MEMORY.md`
- **Auto-Summarization** - Old logs summarized weekly
- **Archiving** - 30+ day summaries archived monthly

## API Endpoints

### Authentication

- `POST /api/auth/login` - Login with password
- `GET /api/auth/verify` - Verify JWT token

### Chat

- `GET /api/sessions` - Get all chat sessions
- `POST /api/sessions` - Create new session
- `GET /api/sessions/:id/messages` - Get session messages
- `POST /api/chat` - Send message to AI

### Email

- `POST /api/generate-email` - Generate professional email

## Scripts

```bash
npm run dev      # Development server
npm run build    # Production build
npm start        # Start production server
npm run check    # TypeScript type check
```

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open Pull Request

## License

MIT License - see [LICENSE](LICENSE)

## Acknowledgments

- [Google Gemini AI](https://ai.google.dev/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Lucide Icons](https://lucide.dev/)
