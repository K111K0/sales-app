<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Dhyafatech Management

A modern sales management application with Supabase integration for authentication, data persistence, and real-time features.

View your app in AI Studio: https://ai.studio/apps/drive/1ESehPL1M_tMK10r58pQ-8o7JbjUjmCq1

## Prerequisites

- Node.js (v18 or higher)
- A Supabase account and project
- Gemini API key (for voice assistant features)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create or update `.env.local` with the following variables:

```env
# Gemini API Key (for voice assistant)
VITE_GEMINI_API_KEY=your_gemini_api_key_here

# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key
# optional backward-compatible alias:
# VITE_SUPABASE_KEY=your_supabase_anon_or_publishable_key
```

**Where to find your Supabase credentials:**
1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to Settings → API
4. Copy the "Project URL" for `VITE_SUPABASE_URL`
5. Copy the "anon public" (or publishable) key for `VITE_SUPABASE_ANON_KEY`

### 3. Set Up Database Schema

Run the SQL schema in your Supabase project:

1. Go to your Supabase Dashboard
2. Navigate to SQL Editor
3. Run `supabase_schema.sql`
4. Run `supabase_analytics_schema.sql`

If your project already exists and you are seeing errors like `PGRST205` for missing tables
(`location_tracking`, `analytics_orders`, `analytics_quotations`, `analytics_targets`),
run `FIX_MISSING_SUPABASE_TABLES.sql` instead.

This will create:
- Core operational tables (profiles, visits, calls, targets, location tracking)
- Analytics tables (analytics_visits, analytics_calls, analytics_orders, analytics_quotations, analytics_targets, analytics_tracking)
- Row Level Security (RLS) policies
- Triggers for automatic profile creation on user signup

### 4. Run the Application

```bash
npm run dev
```

The app will be available at `http://localhost:9090`

## Features

- ✅ **Authentication**: Email/password authentication with Supabase Auth
- ✅ **User Profiles**: Automatic profile creation with role-based access control
- ✅ **Visit Tracking**: Store and retrieve customer visits with location data
- ✅ **Route Protection**: Protected routes that require authentication
- ✅ **Real-time Data**: Supabase integration for real-time data synchronization
- ✅ **Offline Support**: Fallback to local storage when Supabase is unavailable

## Project Structure

```
DhyafaTech-Management/
├── components/          # React components
│   ├── Layout.tsx       # Main layout with navigation
│   ├── ProtectedRoute.tsx  # Route protection component
│   └── ...
├── lib/
│   └── supabase.ts     # Supabase client configuration
├── pages/              # Page components
│   ├── Login.tsx       # Authentication page
│   ├── Dashboard.tsx   # Main dashboard
│   └── ...
├── services/
│   └── api.ts          # API service layer (Supabase integration)
├── store.ts            # Zustand state management
├── supabase_schema.sql # Database schema
└── .env.local          # Environment variables (not committed)
```

## Supabase Integration

The app uses Supabase for:

- **Authentication**: User signup, login, and session management
- **Database**: PostgreSQL database for visits and profiles
- **Row Level Security**: Data isolation per user
- **Real-time**: Automatic data synchronization

All database operations are handled through the `services/api.ts` file, which provides a clean abstraction over Supabase queries.
