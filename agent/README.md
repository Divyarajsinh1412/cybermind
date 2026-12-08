# CyberMind Windows Demo PC Agent — Two-PC Live Demonstration Setup

This lightweight endpoint agent connects **two authorized physical Windows computers (`DEMO-PC-01` and `DEMO-PC-02`)** directly into the existing **CyberMind Computer Lab Monitoring** PC cards grid.

## Privacy & Permissions
- Only run this agent on computers authorized by your college or the device owner.
- **Strictly Prohibited**: No keylogging, no passwords, no screenshots, no browser history, and no private file collection.
- **Collected Data Only**:
  - Actual Windows hostname, local LAN IPv4 address, and Windows OS edition/version
  - Heartbeat liveness & basic system health (`Agent Connected`, `Agent Disconnected`)
  - Permitted process start/stop events for **Google Chrome** and **Windows Notepad** (`Chrome Started`, `Chrome Stopped`, `Notepad Started`, `Notepad Stopped`)

---

## Step 1 — Ensure LAN Access to the CyberMind Backend
1. On the host machine running CyberMind backend (`PORT=5000`), verify your LAN IPv4 address shown in the **Add Demo PC** modal (e.g., `http://192.168.0.102:5000`, or your institutional HTTPS URL). Do **not** use `localhost` or `127.0.0.1` on the second remote PC.
2. Allow inbound TCP port `5000` (or reverse-proxy `443`) on the host Windows Firewall so the second PC on the same LAN can reach the backend:
   ```powershell
   New-NetFirewallRule -DisplayName "CyberMind Backend Port 5000" -Direction Inbound -Protocol TCP -LocalPort 5000 -Action Allow
   ```

## Step 2 — Register DEMO-PC-01 and DEMO-PC-02 in CyberMind
1. Open the **Computer Lab Monitoring** screen (`Laboratory Seating Map`).
2. Click **+ Add Demo PC**.
3. Register `DEMO-PC-01`, copy the displayed one-time registration command (contains the one-time token and your LAN/HTTPS backend URL).
4. Click **+ Add Demo PC** again to register `DEMO-PC-02` and copy its one-time command.

## Step 3 — Install & Run the Agent on Both Windows Demo PCs
Copy the `agent/` folder (`cybermind_agent.js`, `install_agent.ps1`) to each Windows computer (requires Node.js 18+).

### On Physical PC 1 (`DEMO-PC-01`):
```powershell
cd agent
node cybermind_agent.js --token "<DEMO_PC_01_TOKEN>" --server "http://<HOST_LAN_IP>:5000"
```

### On Physical PC 2 (`DEMO-PC-02`):
```powershell
cd agent
node cybermind_agent.js --token "<DEMO_PC_02_TOKEN>" --server "http://<HOST_LAN_IP>:5000"
```

Once enrolled (`agent_state.json` is saved locally), subsequent runs only need:
```powershell
node cybermind_agent.js
```

## Step 4 — Live Demonstration Walkthrough
1. Both `DEMO-PC-01` and `DEMO-PC-02` appear **ONLINE** in the existing **Computer Lab Monitoring** PC grid with their actual hostname, LAN IP, Windows OS, and last heartbeat.
2. Open **Google Chrome** on PC 1 -> card & detail drawer immediately record **`Chrome Started`** with exact timestamp.
3. Open **Notepad** on PC 2 -> card & detail drawer immediately record **`Notepad Started`** with exact timestamp.
4. Close Chrome or Notepad -> records **`Chrome Stopped`** / **`Notepad Stopped`**.
5. Press `Ctrl+C` (or close terminal) on one PC's agent -> that PC transitions to **OFFLINE** with **`Agent Disconnected`**.
6. Click any Demo PC card -> inspect full details or click **Revoke Demo PC** to permanently revoke its device credential.
