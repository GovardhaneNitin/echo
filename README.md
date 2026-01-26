# Echo - Personal Work Assistant

An AI-powered personal work assistant platform built with React and Express that helps you manage tasks, generate professional emails, and maintain persistent conversation context.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-blue)
![React](https://img.shields.io/badge/React-18.3.1-blue)
![Express](https://img.shields.io/badge/Express-5.0.1-green)

## Overview

Echo is a personal AI-powered work assistant that provides a single persistent chat interface where you interact with an AI assistant powered by Google's Gemini. The key feature is **persistent memory** - the assistant remembers everything discussed across the entire conversation history, making it a truly personalized work companion.

### Key Features

- 🤖 **AI-Powered Assistant**: Leverages Google Gemini for intelligent responses and work guidance
- 💬 **Single Chat Experience**: One persistent conversation with complete context retention
- 📧 **Email Generation**: Create professional emails (daily reports, replies, follow-ups)
- 📎 **File Upload Support**: Drag-and-drop file and image attachments
- 🌓 **Dark/Light Theme**: Professional workspace aesthetic with theme switching
- 🧠 **Persistent Memory**: AI remembers all conversations for contextual assistance

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** - Build tool and dev server
- **Wouter** - Lightweight React routing
- **TanStack React Query** - Server state management
- **shadcn/ui** - Component library (built on Radix UI)
- **Tailwind CSS** - Styling with dark/light mode support
- **Framer Motion** - Animations

### Backend
- **Express.js 5** with TypeScript
- **Google Gemini AI** - AI assistant capabilities
- **Drizzle ORM** - Database toolkit
- **PostgreSQL** - Database (via pg driver)
- **Passport.js** - Authentication
- **WebSockets** - Real-time communication

## Prerequisites

- **Node.js** 20.x or higher
- **npm** (comes with Node.js)
- **PostgreSQL** (optional, for persistent storage)
- **Google Gemini API Key** (required for AI features)

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/GovardhaneNitin/echo.git
   cd echo
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key_here
   NODE_ENV=development
   PORT=5000
   ```

   To get a Gemini API key:
   - Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Create a new API key
   - Copy and paste it into your `.env` file

4. **Set up the database** (if using PostgreSQL)
   ```bash
   npm run db:push
   ```

## Usage

### Development Mode

Start the development server with hot reload:

```bash
npm run dev
```

The application will be available at `http://localhost:5000`

### Production Build

Build the application for production:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

### Type Checking

Run TypeScript type checking:

```bash
npm run check
```

## Project Structure

```
echo/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── pages/         # Route pages (home, etc.)
│   │   ├── components/    # React components
│   │   ├── hooks/         # Custom React hooks
│   │   └── lib/           # Utilities and helpers
│   ├── public/            # Static assets
│   └── index.html         # HTML entry point
├── server/                # Backend Express application
│   ├── index.ts           # Server entry point
│   ├── routes.ts          # API route definitions
│   ├── gemini.ts          # Google Gemini AI integration
│   ├── storage.ts         # In-memory data storage
│   ├── static.ts          # Static file serving
│   └── vite.ts            # Vite middleware for dev
├── shared/                # Shared types and schemas
├── script/                # Build scripts
├── dist/                  # Production build output
└── package.json           # Project dependencies and scripts
```

## API Endpoints

### Chat
- `GET /api/messages` - Retrieve chat messages
- `POST /api/messages` - Send a new message to the AI assistant
- `POST /api/messages/file` - Upload file attachments

### Email Generation
- `POST /api/generate-email` - Generate professional emails based on prompts

### Session Management
- Session management endpoints for user authentication

## Key Components

### Frontend Components
- `home.tsx` - Main page with single chat interface
- `navbar.tsx` - Simple navbar with logo and daily report toggle
- `chat-view.tsx` - Chat display with message history
- `chat-input.tsx` - Message input with file upload support
- `email-generator.tsx` - Email generation tool

### Backend Services
- `gemini.ts` - AI integration with memory-focused prompts
- `storage.ts` - In-memory data storage (can be replaced with database)
- `routes.ts` - RESTful API endpoints

## Configuration

### Tailwind CSS
The project uses Tailwind CSS v3 with custom configuration in `tailwind.config.ts`. Theme variables are defined using CSS custom properties for easy dark/light mode switching.

### TypeScript
TypeScript configuration is in `tsconfig.json` with strict mode enabled for better type safety.

### Vite
Build configuration is in `vite.config.ts` with React plugin and custom plugins for development.

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Built with [Google Gemini AI](https://ai.google.dev/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Icons from [Lucide React](https://lucide.dev/)

## Support

For issues and questions, please open an issue on GitHub.

## Roadmap

- [ ] Google Calendar integration
- [ ] Enhanced file processing capabilities
- [ ] Multi-user support
- [ ] Advanced email templates
- [ ] Task management features
- [ ] Custom AI personality settings
