# Campus Lost & Found

A full-stack web application designed for university campuses to report, browse, claim, and manage lost and found items securely.

## Features

- **Authentication & Role-Based Access**
  - Student registration and login with JWT authentication
  - Account status checks (`is_blocked`) and protected routes
  - Forgot-password workflow using SHA-256 hashed 6-digit OTPs (15-minute expiration) delivered via SMTP
- **User Profile Management**
  - View locked academic identity fields (`Email` and permanent `Student ID`)
  - Update display name and contact information
- **Lost & Found Listings**
  - Browse and search reported lost or found items
  - Post new item reports with descriptions, locations, and details
  - Manage personal posts and claims from the user dashboard
- **Admin Moderation**
  - Admin dashboard to review reports, manage listings, and moderate user accounts
- **UI & Localization**
  - Responsive interface built with Tailwind CSS (zinc theme)
  - Light/dark theme switcher and multi-language toggle

## Tech Stack

- **Frontend:** React, Vite, React Router, Tailwind CSS, Axios, Lucide Icons
- **Backend:** Node.js, Express, `bcryptjs`, `jsonwebtoken`, Nodemailer (Gmail SMTP)
- **Database:** TiDB (MySQL-compatible distributed SQL database)

## Project Structure

```text
Campus_lost_and_found/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── api/            # Axios client configuration
│   │   ├── components/     # Reusable UI components (Navbar, ThemeSwitcher, etc.)
│   │   ├── context/        # Auth and Language React contexts
│   │   ├── pages/          # Application pages (Browse, Post, Dashboard, Profile, Auth, Admin)
│   │   └── utils/          # Error handling and helper utilities
│   └── package.json
├── server/                 # Node.js + Express backend
│   ├── routes/             # API route handlers (authRoutes, itemRoutes, etc.)
│   ├── middleware/         # JWT authentication & admin authorization guards
│   ├── db.js               # TiDB connection pool
│   ├── server.js           # Express app entry point
│   └── package.json
└── README.md