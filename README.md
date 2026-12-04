<div align="center">

# ⚡ LeetLab

**A Self-Hosted, Full-Stack Competitive Programming & Technical Interview Preparation Platform**

[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Native_Driver-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4_%2B_DaisyUI-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Judge0](https://img.shields.io/badge/Judge0-Code_Sandbox-FF6B6B?style=for-the-badge&logo=codeforces&logoColor=white)](https://judge0.com/)

[Features](#-key-features) • [Tech Stack](#-tech-stack) • [Architecture](#-database-schema) • [Getting Started](#-getting-started) • [API Reference](#-api-overview)

</div>

---

## 📖 Overview

**LeetLab** is a modern, self-hosted coding platform inspired by LeetCode, engineered on the **MERN stack** (MongoDB, Express, React, Node.js). Designed for developers preparing for technical interviews and educators hosting custom coding challenges, LeetLab features an integrated **Monaco Editor**, real-time multi-language code execution via **Judge0 CE**, role-based access control (RBAC), custom problem playlists, and detailed analytics dashboards.

---

## ✨ Key Features

### 💻 Real-Time Multi-Language Code Sandbox
* **Supported Languages:** Execute and validate code in **C++, Python, JavaScript, and Java** with sub-second turnaround via **Judge0 CE**.
* **IDE-Grade Workspace:** Powered by `@monaco-editor/react` with native syntax highlighting and a custom **C++ auto-formatter** (`Shift + Alt + F`) for clean brace-indentation and access-specifier styling.
* **Run vs. Submit:** Test solutions against sample inputs before committing full submissions to evaluate all hidden test cases, execution time, and memory usage.

### 🛡️ Admin Problem Studio & Auto-Verification
* **Protected Admin Workflows:** Guarded by JWT authentication, `AdminRoute` frontend checkpoints, and `checkAdmin` middleware.
* **Automated Reference Verification:** When creating or updating a problem, the backend automatically compiles and runs the admin's `referenceSolutions` against every test case on Judge0—guaranteeing 100% valid problems before persisting to MongoDB.
* **Quick-Start Templates:** Built-in *"Load Sample"* helper pre-populates boilerplate configurations (e.g., *Climbing Stairs*, *Valid Palindrome*) to accelerate problem authoring.

### 📊 Interactive Dashboard & Analytics Profile
* **Problem Explorer:** Filter problems dynamically by title, difficulty (`EASY`, `MEDIUM`, `HARD`), and topic tags, complete with solved-status indicators and pagination.
* **Glassmorphic Profile & Progress Gauges:** Visualizes solved ratios across difficulty tiers alongside radial progress rings.
* **Submission History Inspector:** Review past attempts and inspect submitted source code in a syntax-highlighted read-only Monaco modal.

### 📚 Custom Playlists & Landing Experience
* **Curated Problem Lists:** Create, organize, and manage custom study playlists with live problem counts and expandable views.
* **Animated Landing Page:** Features Framer Motion transitions, highlight grids, and an interactive **AI Coach** preview showcasing complexity optimization suggestions.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Zustand, React Router DOM, Tailwind CSS v4, DaisyUI v5, Framer Motion |
| **Editor & Forms** | Monaco Editor (`@monaco-editor/react`), React Hook Form, Zod, React Hot Toast, Axios |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs` |
| **Database** | MongoDB, MongoDB Node.js Driver |
| **Execution Engine** | Judge0 CE API |

---

## 🗄️ Database Schema

LeetLab stores users, problems, submissions, test-case telemetry, and playlists in MongoDB collections:

```mermaid
erDiagram
    User ||--o{ Problem : "creates"
    User ||--o{ Submission : "submits"
    User ||--o{ ProblemSolved : "solves"
    User ||--o{ Playlist : "owns"

    Problem ||--o{ Submission : "has"
    Problem ||--o{ ProblemSolved : "has_solves"
    Problem ||--o{ ProblemInPlaylist : "contained_in"

    Playlist ||--o{ ProblemInPlaylist : "contains"

    Submission ||--o{ TestCaseResult : "produces"
```

---

## 📂 Project Structure

```text
leetlab-main/
├── backend/
│   ├── prisma/
│   ├── scripts/
│   │   └── seed.js                   # MongoDB problem seed data
│   ├── src/
│   │   ├── controllers/              # Auth, execution, problem, profile & playlist logic
│   │   ├── libs/                     # MongoDB client & Judge0 API integration helpers
│   │   ├── middleware/               # JWT verification & ADMIN role guards
│   │   ├── routes/                   # RESTful API route definitions (/api/v1/*)
│   │   └── index.js                  # Express server entry point
│   ├── package.json
│   └── problem.json                  # Sample problem seed configurations
└── frontend/
    ├── src/
    │   ├── components/               # ProblemTable, CreateProblemForm, Submission modals
    │   ├── layout/                   # Shared app shell & navigation layout
    │   ├── lib/                      # Pre-configured Axios HTTP client
    │   ├── page/                     # Landing, Home, ProblemPage, Profile, Playlists
    │   ├── store/                    # Zustand state stores (Auth, Execution, Problems, etc.)
    │   └── App.jsx                   # Client routing & auth checkpoints
    ├── package.json
    └── vite.config.js
```

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** (v18+ recommended)
* **MongoDB Community Server**, installed and running locally
* **Judge0 CE API** endpoint & key (via RapidAPI or self-hosted Judge0 instance)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/leetlab.git
cd leetlab
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env`, then set a unique `JWT_SECRET` and your Judge0 API credentials:
```env
PORT=8080
MONGODB_URI="mongodb://127.0.0.1:27017/leetlab"
JWT_SECRET="replace_with_a_long_random_secret"
JUDGE0_API_URL="https://judge0-ce.p.rapidapi.com"
JUDGE0_API_KEY="replace_with_your_judge0_api_key"
FRONTEND_URL="http://localhost:5173"
```

Ensure the MongoDB service is running, then start the backend:
```bash
npm run dev
```

### 3. Frontend Setup
Open a new terminal window and navigate to `frontend/`:
```bash
cd frontend
npm install
```

Create a `.env` file inside `frontend/` (the default backend URL matches the backend's port 8080):
```env
VITE_API_BASE_URL="http://localhost:8080/api/v1"
```

Start the Vite development server:
```bash
npm run dev
```

Visit **`http://localhost:5173`** in your browser to explore LeetLab!

---

## 🔌 API Overview

| Base Route | Description | Access |
| :--- | :--- | :--- |
| `/api/v1/auth` | User registration, login, logout, and session check | Public / Authenticated |
| `/api/v1/problems` | Fetch problems, create/update/delete challenges | Authenticated / Admin |
| `/api/v1/execute-code` | Run sample test cases or submit final code to Judge0 | Authenticated |
| `/api/v1/submission` | Retrieve submission history and per-test-case metrics | Authenticated |
| `/api/v1/profile` | Aggregated user solve stats, difficulty breakdown & recent activity | Authenticated |
| `/api/v1/playlist` | Create playlists and add/remove curated problems | Authenticated |

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!
1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

<div align="center">
  Built with ❤️ using React, Node.js, MongoDB, and Judge0.
</div>
