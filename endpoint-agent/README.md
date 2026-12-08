# CyberMind AI SOC — Windows Endpoint Agent (`endpoint-agent/`)

Lightweight Python monitoring agent for connecting two authorized college demonstration PCs (`DEMO-PC-01` and `DEMO-PC-02`) into the existing **CyberMind Computer Lab Monitoring** grid over Wi-Fi/LAN.

## Privacy & Institutional Authorization
- Run ONLY on computers owned by your college or explicitly authorized by the device owner.
- **Collected telemetry**: Computer hostname, local LAN IPv4 address, Windows OS version, periodic heartbeats, and `chrome.exe` / `notepad.exe` process start/stop events.
- **Never collected**: Keystrokes, passwords, screenshots, browser history, or private files.

---

## Quick Installation on DEMO-PC-01 & DEMO-PC-02
1. Install **Python 3.10+** (check *"Add python.exe to PATH"*).
2. Copy this `endpoint-agent/` folder to each Windows demonstration PC.
3. Double-click or run `install.bat` inside `endpoint-agent\`.
4. In CyberMind's **Laboratory Seating Map**, click **`+ Add Demo PC`** to register `DEMO-PC-01` and `DEMO-PC-02` and copy each PC's one-time registration command:
   ```bat
   python agent.py --device-id DEMO-PC-01 --token "<ONE_TIME_TOKEN>" --server "http://<MAIN_LAPTOP_LAN_IP>:5000"
   ```
5. On subsequent runs, double-click `start-agent.bat` (or run `python agent.py`) — device credentials are saved securely in `agent_state.json`.
