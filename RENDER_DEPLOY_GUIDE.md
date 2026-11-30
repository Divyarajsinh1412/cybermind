# Deploying CyberMind on Render (Step-by-Step Guide)

CyberMind is configured for zero-configuration, 1-click deployment on [Render](https://render.com/).

---

## Method 1: Automatic Blueprint Deployment (Recommended - 1 Click)

1. Log in to your Render dashboard at [https://dashboard.render.com/](https://dashboard.render.com/).
2. Click **New +** in the top navigation bar.
3. Select **Blueprint**.
4. Connect your GitHub repository:
   ```
   https://github.com/Divyarajsinh1412/cybermind
   ```
5. Render will automatically detect [`render.yaml`](render.yaml) and configure:
   * **Service Name**: `cybermind-enterprise`
   * **Runtime**: Node.js
   * **Build Command**: `npm run build` (builds the React frontend and installs backend dependencies)
   * **Start Command**: `npm start` (starts the Express server with automated SQLite schema initialization & static React serving)
   * **Plan**: Free
6. Click **Apply**.
7. Render will build and deploy your project. Once finished, you will receive a public URL:
   `https://cybermind-enterprise-xxxx.onrender.com`

---

## Method 2: Manual Web Service Deployment

If you prefer to configure manually without a Blueprint:

1. In Render Dashboard, click **New +** &rarr; **Web Service**.
2. Select your repository: `Divyarajsinh1412/cybermind`.
3. Configure the following settings:
   * **Name**: `cybermind-enterprise`
   * **Region**: Oregon (US West) or Frankfurt (EU)
   * **Branch**: `main`
   * **Root Directory**: *(Leave empty)*
   * **Runtime**: `Node`
   * **Build Command**: `npm run build`
   * **Start Command**: `npm start`
   * **Instance Type**: `Free`
4. Add the following **Environment Variables**:
   * `NODE_ENV` = `production`
   * `PORT` = `10000`
   * `HOST` = `0.0.0.0`
   * `JWT_SECRET` = `cybermind_production_secure_token_2026` *(or any random secret string)*
   * `DB_TYPE` = `sqlite`
   * `DB_SQLITE_PATH` = `database/cybermind.sqlite`
5. Click **Create Web Service**.

---

## Features on Render
* **Unified Single-URL Fullstack**: Both the React UI, the REST API (`/api/*`), and real-time WebSockets (`/ws/alerts`) run on a single Render URL.
* **Automated SQLite Seeding**: The server automatically provisions all tables, default evaluation credentials, and 30 simulated lab computers upon first launch.
* **Evaluation Credentials**:
  * **Executive (Business Guardian)**: `business@cybermind.com` / `Password@123`
  * **Examiner (Academic Guardian)**: `examiner@cybermind.com` / `Password@123`
  * **IT SOC Lead (Operations & PTDL)**: `admin@cybermind.com` / `Password@123`
