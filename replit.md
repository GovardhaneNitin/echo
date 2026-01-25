# Echo - Personal Work Assistant

## Overview

Echo is a personal AI-powered work assistant platform built with a React frontend and Express backend. The application provides a **single persistent chat interface** where users interact with an AI assistant named "Echo" (powered by Google's Gemini) that helps with work-related tasks. The key feature is **persistent memory** - the assistant remembers everything discussed across the entire conversation history.

Key features:
- Single chat experience with persistent memory
- AI-powered work guidance using Google Gemini
- Professional email generation (daily reports, replies, follow-ups)
- File/image upload support with drag-and-drop
- Dark/light theme with professional workspace aesthetic

## User Preferences

- **User's name**: Nitin (Echo always addresses user by name)
- Preferred communication style: Simple, everyday language
- Single chat design (no multiple sessions)
- Memory/context as a key feature

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (dark/light mode)
- **Build Tool**: Vite with React plugin

Key components:
- `client/src/pages/home.tsx` - Main page with single chat interface
- `client/src/components/navbar.tsx` - Simple navbar with logo and daily report toggle
- `client/src/components/chat-view.tsx` - Chat display with messages
- `client/src/components/chat-input.tsx` - Message input with file upload
- `client/src/components/email-generator.tsx` - Email generation tool

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful endpoints under `/api/`
- **Storage**: In-memory storage (`MemStorage`)
- **AI Integration**: Google Gemini AI for chat responses and email generation

Key files:
- `server/routes.ts` - API endpoints
- `server/storage.ts` - In-memory data storage
- `server/gemini.ts` - Gemini AI integration with memory-focused prompt

### Data Model
- **Sessions**: Single default session for persistent chat
- **Messages**: Individual chat messages with optional file attachments

### Build System
- **Development**: tsx for running TypeScript directly
- **Production Build**: esbuild for server bundling, Vite for client
- **Output**: `dist/` directory with `dist/public/` for static assets

## External Dependencies

### AI Services
- **Google Gemini AI** (`@google/genai`): Powers the WorkMate assistant for chat responses and email generation. Requires `GEMINI_API_KEY` environment variable.

### UI Framework
- **Radix UI**: Comprehensive set of accessible UI primitives
- **shadcn/ui**: Pre-configured component library using Radix primitives
- **Tailwind CSS**: Utility-first CSS framework with custom theme configuration

### Key Libraries
- **TanStack React Query**: Server state management and caching
- **Zod**: Runtime schema validation (used with drizzle-zod for type generation)
- **date-fns**: Date manipulation utilities
- **lucide-react**: Icon library

## Recent Changes

- Chat and Daily Report now share context (email generator uses chat history)
- Redesigned to single-chat experience (removed multiple sessions/sidebar)
- Added simple navbar with logo and daily report toggle
- Enhanced AI prompt to emphasize memory and context retention
- Changed logo to laptop icon for work-specific branding

## Pending Integrations

- **Google Calendar**: Integration was offered but not set up. To add calendar context, the user needs to connect their Google Calendar through the Replit integration system.
