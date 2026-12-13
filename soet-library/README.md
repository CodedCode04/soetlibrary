# 📚 SOET Library – Digital Library Management System

**School of Engineering and Technology (SoET)**  
**Samrat Vikramaditya Vishwavidyalaya, Ujjain**

A high-performance, modern, and comprehensive Digital Library Management System. Developed by the ECS students to digitize book cataloging, fine processing, real-time transaction tracking, and authenticated student management.

## 🚀 Technical Highlights & Features

- **Next.js & Supabase Edge-First Architecture**: Built on the Next.js App Router for server-rendered UI and dynamic dashboard analytics.
- **University Role Management**: Granular permissions for Administrators, Librarians, Faculty, and Students with access verification middleware.
- **Asset / Student Data Processing**: Secure PDF, CSV, and Excel uploading for complete student master data parsing.
- **Cloudflare Pages with OpenNext**: Optimized edge-compatible deployment for sub-second page loads and zero cold starts.
- **Robust Fine Processing**: Built-in try/catch protected transactional calculations for books issue/return.

---

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| **Core Framework** | Next.js 15 (App Router), React 19, TypeScript |
| **Backend & Edge** | Next.js API Routes, Cloudflare Pages |
| **Styling & UI** | Bootstrap 5, Vanilla CSS (High specificity selector overriding) |
| **Database & Auth** | Supabase PostgreSQL, Supabase GoTrue Authentication |
| **Asset Syncing** | OpenNext (Asset Syncing via `.open-next.assets`) |

---

## 📁 Repository Structure

```text
soet-library/
├── 📁 src/
│   ├── 📁 app/                    # Next.js App Router Pages and APIs
│   │   ├── 📁 (authenticated)     # Protected Modules (Settings, Transactions)
│   │   ├── 📁 (public)            # Public Modules (Home, Auth)
│   │   └── 📁 api                 # REST and Cloudflare API Endpoints
│   ├── 📁 components/             # Reusable UI Elements and Layout
│   └── 📁 lib/                    # Supabase Client, Auth Helpers, Middlewares
├── 📁 public/                     # Static Assets, PWA Webmanifest
├── 📄 package.json                # Project dependencies and build scripts
├── 📄 wrangler.toml               # Cloudflare Pages deployment configuration
└── 📄 open-next.config.ts        # OpenNext Edge adaptation setup
```

---

## 💻 Getting Started Locally

### 1. Requirements
- Node.js `20.x` or higher
- npm / pnpm / bun

### 2. Configure Environment Variables
Create a `.env.local` file inside the `soet-library/` directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_JWT_SECRET=your_supabase_jwt_secret
```

### 3. Installation & Local Execution
```bash
# Navigate to the soet-library folder
cd soet-library

# Install dependencies
npm install

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to explore the platform.

---

## 🌐 Production Deployment (Cloudflare Pages)

To guarantee that static files and CSS chunk hashes load correctly on Cloudflare without returning 404s, the build script uses a special asset synchronization pipeline.

Build the application for Cloudflare Pages using:
```bash
npm run build:cf
```

### Asset Synchronizing Pipeline (`package.json`)
```json
"build:cf": "open-next build --target cloudflare && node -e \"fs.cpSync('.open-next/assets', '.open-next', {recursive:true, force:true})\""
```

---

## 👨‍💻 Developed By

**Narayanam Dubey, Yash Yadav, and Shashank Rathore**  
*Batch of 2022-2026*  
Department of Electronics and Computer Science (ECS)  

Under the guidance of:  
**Prof. Ashish Suryavanshi**, H.O.D. (ECS)  
*Samrat Vikramaditya Vishwavidyalaya, Ujjain*

---

© 2026 SOET Library - School of Engineering and Technology, Ujjain
