# Overview

CaddyShack is a subscription-based golf platform ($4.99/month) that blends real-world golf services with cutting-edge AI features. The application provides a comprehensive golf ecosystem including caddy marketplace, AI-powered golf assistance, social networking, tee time booking, scorecards, and pro shop functionality. Built as a mobile-first React application with Express backend and PostgreSQL database.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React + TypeScript**: Single-page application using React 18 with TypeScript for type safety
- **Vite**: Development server and build tool for fast hot module replacement
- **Wouter**: Lightweight client-side routing library
- **Tailwind CSS + shadcn/ui**: Utility-first CSS framework with pre-built component library
- **TanStack Query**: Server state management and data fetching with caching
- **Mobile-first Design**: Responsive design optimized for mobile devices with bottom navigation

## Backend Architecture
- **Express.js**: Node.js web framework handling API routes and middleware
- **TypeScript**: Full-stack type safety with ES modules
- **Session-based Authentication**: Express sessions with PostgreSQL storage
- **Replit Auth Integration**: OAuth-based authentication using Replit's identity provider
- **RESTful API**: Standard HTTP methods for CRUD operations on resources

## Data Storage
- **PostgreSQL**: Primary database using Neon serverless PostgreSQL
- **Drizzle ORM**: Type-safe database schema and query builder
- **Database Schema**: Normalized tables for users, caddies, posts, scorecards, tee time bookings, golf courses, and products
- **Session Storage**: PostgreSQL-backed session store for authentication persistence

## Authentication & Authorization
- **Replit OAuth**: Integration with Replit's OpenID Connect authentication
- **Passport.js**: Authentication middleware for handling OAuth flows
- **Session Management**: Server-side session storage with secure cookies
- **Route Protection**: Middleware-based authentication checks for protected endpoints

## Component Architecture
- **Feature-based Components**: Modular components for each major feature (AI Caddy, Social Feed, Marketplace, etc.)
- **Shared UI Components**: Reusable component library based on Radix UI primitives
- **Context Providers**: React context for global state management (auth, toasts, queries)
- **Bottom Navigation**: Tab-based mobile navigation pattern

## Build & Deployment
- **Development**: Vite dev server with Express backend proxy
- **Production Build**: Vite builds static assets, esbuild bundles server code
- **Environment Configuration**: Environment variables for database and auth configuration

# AI Systems (Enhanced)

## Autonomous AI Product Improver (API) 
- **Autonomous Feature Generation**: Generates 8 killer app features automatically (AI Coach, AR Training, Social Challenges, etc.)
- **Business Impact Analysis**: Predicts revenue, retention, and engagement improvements
- **Quality-Gated Deployments**: Only deploys features when code quality score > 75
- **Auto-Implementation**: Automatically implements low-risk, high-impact features
- **Deterministic Scheduling**: Runs feature generation every 12 cycles (1 hour) instead of random

## AI Debugging Machine (ADM) with 24/7 Monitoring
- **24/7 Code Quality Monitoring**: Comprehensive scans every 2 minutes detecting 1,300+ issues
- **Real-Time Issue Detection**: TypeScript errors, ESLint issues, code duplication, complexity, security
- **Auto-Fix Capabilities**: Automatically fixes low-risk issues (unused imports, style issues)
- **Quality Scoring**: 0-100 score with trend analysis and health classification
- **Deep Analysis**: Advanced architectural pattern analysis every 30 minutes

## Enhanced Capabilities
- **100% Working Code Guarantee**: Quality gates block deployments when code health is poor
- **Autonomous Feature Development**: AI generates and implements features without human intervention
- **Complete Codebase Monitoring**: Detects duplications, incomplete code, performance issues
- **Business-Driven AI**: Features prioritized by revenue/retention impact, not just technical merit

## Current Status (Live Monitoring)
- **Code Quality Score**: 0/100 (critical) - Found 1,363 issues (45 critical, 102 high, 1,216 medium)
- **Quality Gate Status**: ACTIVE - Successfully blocking poor quality deployments
- **Feature Generation**: Autonomous, quality-gated, running every hour
- **Monitoring Frequency**: Every 2 minutes (light scan) + 30 minutes (deep analysis)

# External Dependencies

## Database & Storage
- **@neondatabase/serverless**: Neon PostgreSQL serverless driver for database connections
- **drizzle-orm**: Type-safe ORM for database operations and schema management
- **connect-pg-simple**: PostgreSQL session store for Express sessions

## Authentication Services
- **openid-client**: OpenID Connect client for Replit OAuth integration
- **passport**: Authentication middleware framework

## Frontend Libraries
- **@tanstack/react-query**: Server state management and data synchronization
- **@radix-ui/react-***: Accessible UI component primitives
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Type-safe CSS class variants
- **wouter**: Lightweight React router

## Development Tools
- **vite**: Frontend build tool and development server
- **typescript**: Static type checking
- **drizzle-kit**: Database schema migration and management
- **@replit/vite-plugin-***: Replit-specific development plugins

## External APIs (Planned)
- **Golf Course APIs**: Integration with GolfNow or similar services for tee time booking
- **Weather APIs**: Real-time weather data for AI caddy recommendations
- **Maps & Location**: Geolocation services for course finding and distance calculations