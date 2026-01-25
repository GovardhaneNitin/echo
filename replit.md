# WorkMate - Personal Work Assistant

## Overview

WorkMate is a personal AI-powered work assistant platform built with a React frontend and Express backend. The application provides a chat interface where users can interact with an AI assistant (powered by Google's Gemini) that helps with work-related tasks, including drafting professional emails, managing work situations, and providing practical guidance. The assistant is themed as a programmer/coder workspace with dark mode support.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (dark/light mode)
- **Build Tool**: Vite with React plugin

The frontend follows a component-based architecture with:
- Pages in `client/src/pages/`
- Reusable components in `client/src/components/`
- UI primitives in `client/src/components/ui/`
- Custom hooks in `client/src/hooks/`

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful endpoints under `/api/`
- **Database ORM**: Drizzle ORM with PostgreSQL
- **AI Integration**: Google Gemini AI for chat responses and email generation

The backend uses an in-memory storage implementation (`MemStorage`) that can be swapped for database storage. Key entities include:
- Sessions: Chat conversation containers
- Messages: Individual chat messages with optional file attachments

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts`
- **Migrations**: Generated in `./migrations` directory
- **Session Storage**: Currently uses in-memory storage with interface designed for easy database migration

### Build System
- **Development**: tsx for running TypeScript directly
- **Production Build**: esbuild for server bundling, Vite for client
- **Output**: `dist/` directory with `dist/public/` for static assets

## External Dependencies

### AI Services
- **Google Gemini AI** (`@google/genai`): Powers the WorkMate assistant for chat responses and email generation. Requires `GEMINI_API_KEY` environment variable.

### Database
- **PostgreSQL**: Primary database, requires `DATABASE_URL` environment variable
- **Drizzle ORM**: Type-safe database operations with schema-first approach
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### UI Framework
- **Radix UI**: Comprehensive set of accessible UI primitives
- **shadcn/ui**: Pre-configured component library using Radix primitives
- **Tailwind CSS**: Utility-first CSS framework with custom theme configuration

### Key Libraries
- **TanStack React Query**: Server state management and caching
- **Zod**: Runtime schema validation (used with drizzle-zod for type generation)
- **date-fns**: Date manipulation utilities
- **lucide-react**: Icon library