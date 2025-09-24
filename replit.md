# Online English Teaching Opportunities Management System

## Overview

This is a comprehensive web application designed for managing online English teaching job applications and opportunities. The system serves experienced English teachers by providing tools to track company opportunities, manage application workflows, calculate income projections, and analyze market performance. The application features a dashboard-driven interface with company database management, Kanban-style application tracking, interactive income calculators, and detailed analytics for strategic decision making.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built using React with TypeScript, utilizing a component-based architecture with modern tooling:

- **UI Framework**: React 18 with TypeScript for type safety and development efficiency
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, accessible design system
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Form Handling**: React Hook Form with Zod for validation and type-safe form management
- **Build Tool**: Vite for fast development and optimized production builds
- **Charts**: Recharts for data visualization and analytics dashboards

The application follows a modular page-based structure with shared components for consistency across features like dashboard, companies, applications, calculator, analytics, and resources sections.

### Backend Architecture
The backend uses a Node.js/Express.js server with TypeScript:

- **Server Framework**: Express.js with TypeScript for API endpoints and middleware
- **Database Layer**: Drizzle ORM for type-safe database operations and schema management
- **Session Management**: Express sessions with PostgreSQL storage using connect-pg-simple
- **Development Setup**: Hot reload with Vite integration for seamless full-stack development

The API follows RESTful conventions with centralized error handling and logging middleware for request/response tracking.

### Data Storage
The application uses PostgreSQL as the primary database with Drizzle ORM for schema management:

- **Database**: PostgreSQL (configured for Neon serverless deployment)
- **ORM**: Drizzle ORM with TypeScript integration for type-safe queries
- **Schema**: Centralized schema definitions in shared directory for frontend/backend consistency
- **Migrations**: Drizzle-kit for database migrations and schema updates

Key entities include users, companies, applications, income projections, and documents with proper relationships and constraints.

### Authentication and Authorization
The system implements session-based authentication:

- **Session Management**: Express sessions stored in PostgreSQL
- **User Authentication**: Username/password based authentication with secure session handling
- **Authorization**: Route-level protection with user context maintained across requests

### External Dependencies
The application integrates with several third-party services and libraries:

- **Database Hosting**: Neon serverless PostgreSQL for scalable database hosting
- **Email Services**: SendGrid integration for email notifications and communications
- **UI Components**: Radix UI primitives for accessible, unstyled components
- **Icons**: Lucide React for consistent iconography
- **Date Handling**: date-fns for date manipulation and formatting
- **Charts**: Recharts for data visualization
- **Development Tools**: 
  - Replit-specific plugins for development environment integration
  - TypeScript for type safety across the entire stack
  - ESBuild for production bundling
  - PostCSS with Autoprefixer for CSS processing

The architecture prioritizes type safety, developer experience, and scalability while maintaining a clean separation between frontend and backend concerns.