#!/usr/bin/env python3
"""
CyberMind AI SOC - Lightweight Windows Endpoint Monitoring Agent

Designed strictly for authorized demonstration computers (DEMO-PC-01 / DEMO-PC-02).
Privacy policy:
  - Collects ONLY computer hostname, local LAN IPv4, Windows OS version,
    agent heartbeats/health, and process start/stop events for chrome.exe and notepad.exe.
  - NEVER collects keystrokes, passwords, screenshots, browser history, or private files.
"""

import argparse
import datetime
import ipaddress
import json
import os
import platform
import signal
import socket
import subprocess
import sys
import time
import urllib.parse

import psutil
import requests

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(line_buffering=True)

AGENT_VERSION = "1.2.0"
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_CONFIG_PATH = os.path.join(BASE_DIR, "config.json")
DEFAULT_STATE_PATH = os.path.join(BASE_DIR, "agent_state.json")

MONITORED_PROCS = {
    "chrome.exe": ("Chrome Started", "Chrome Stopped"),
    "notepad.exe": ("Notepad Started", "Notepad Stopped"),
}

_running = True


def utc_now_iso() -> str:
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def load_json(path: str, fallback: dict) -> dict:
    try:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
    except Exception as exc:
        print(f"[Agent] Warning reading {path}: {exc}")
    return dict(fallback)


def save_json(path: str, data: dict) -> None:
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


def get_hostname() -> str:
    return socket.gethostname()


def get_local_lan_ipv4(server_url: str = "") -> str:
    """Detect the real active LAN IPv4 address (never hardcoding 127.0.0.1 unless isolated)."""
    # 1. Try routing a UDP socket toward the backend server host (no packets sent)
    try:
        parsed = urllib.parse.urlparse(server_url)
        target_host = parsed.hostname
        target_port = parsed.port or (443 if parsed.scheme == "https" else 80)
        if target_host and target_host not in ("127.0.0.1", "localhost"):
            sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            try:
                sock.connect((target_host, target_port))
                ip = sock.getsockname()[0]
                if ip and not ip.startswith("127."):
                    return ip
            finally:
                sock.close()
    except Exception:
        pass

    # 2. Fallback to psutil interface scan preferring RFC1918 LAN addresses
    candidates = []
    for _iface, addrs in psutil.net_if_addrs().items():
        for addr in addrs:
            if addr.family == socket.AF_INET and addr.address and not addr.address.startswith("127."):
                try:
                    ip_obj = ipaddress.IPv4Address(addr.address)
                    if not ip_obj.is_link_local:
                        candidates.append((ip_obj.is_private, addr.address))
                except ValueError:
                    pass

    candidates.sort(key=lambda item: not item[0])
    if candidates:
        return candidates[0][1]
    return "127.0.0.1"


def get_windows_os_version() -> str:
    """Return human-readable Windows version (e.g. Microsoft Windows 11 Pro 10.0.26200 x64)."""
    if sys.platform == "win32":
        try:
            out = subprocess.check_output(
                [
                    "powershell.exe",
                    "-NoProfile",
                    "-NonInteractive",
                    "-Command",
                    "(Get-CimInstance Win32_OperatingSystem | Select-Object -First 1).Caption",
                ],
                stderr=subprocess.DEVNULL,
                timeout=4,
                text=True,
            ).strip()
            if out:
                return f"{' '.join(out.split())} ({platform.version()} {platform.machine()})"
        except Exception:
            pass
    return f"{platform.system()} {platform.release()} ({platform.version()} {platform.machine()})"


def poll_permitted_processes() -> set:
    """
    Inspect ONLY executable names matching chrome.exe or notepad.exe.
    Never reads command-line arguments, window titles, keystrokes, or browser URLs.
    """
    active = set()
    for proc in psutil.process_iter(attrs=["name"]):
        try:
            name = (proc.info.get("name") or "").lower()
            if name in MONITORED_PROCS:
                active.add(name)
        except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
            continue
    return active


def format_connection_error(exc: Exception, server_url: str) -> str:
    text = str(exc)
    if "ConnectionRefusedError" in text or "10061" in text or "refused" in text.lower():
        return (
            f"Cannot reach CyberMind backend at {server_url} (Connection Refused). "
            "Confirm backend server is running and Windows Firewall allows Private LAN inbound TCP traffic."
        )
    if "TimedOut" in text or "timed out" in text.lower() or "ConnectTimeout" in text:
        return (
            f"Connection timed out contacting {server_url}. "
            "Verify both PCs are on the same Wi-Fi/LAN without AP/client isolation and Windows Firewall permits the backend port."
        )
    if "NameResolutionError" in text or "getaddrinfo" in text.lower():
        return f"Cannot resolve backend address '{server_url}'. Check the server IPv4 address or hostname."
    return f"Network connection error to {server_url}: {exc}"


def enroll_device(
    server_url: str,
    device_id: str,
    token: str,
    verify_tls: bool,
    state_path: str,
) -> dict:
    hostname = get_hostname()
    local_ip = get_local_lan_ipv4(server_url)
    os_info = get_windows_os_version()

    print(f"[Agent] Registering {device_id or 'Workstation'} ({hostname} / {local_ip}) at {server_url}...")
    url = urllib.parse.urljoin(server_url.rstrip("/") + "/", "api/agent/enroll")
    payload = {
        "deviceId": device_id,
        "enrollmentToken": token.strip(),
        "computerName": hostname,
        "hostname": hostname,
        "osInfo": os_info,
        "ipAddress": local_ip,
        "agentVersion": AGENT_VERSION,
    }

    try:
        resp = requests.post(url, json=payload, timeout=10, verify=verify_tls)
    except requests.RequestException as exc:
        print(f"[Agent] ERROR: {format_connection_error(exc, server_url)}")
        sys.exit(1)

    try:
        body = resp.json()
    except ValueError:
        body = {"message": resp.text}

    if resp.status_code not in (200, 201) or not body.get("data", {}).get("deviceCredential"):
        print(f"[Agent] Registration failed (HTTP {resp.status_code}): {body.get('message', body)}")
        sys.exit(1)

    data = body["data"]
    state = {
        "server_url": server_url.rstrip("/"),
        "workstation_id": data["workstationId"],
        "system_id": data["systemId"],
        "computer_name": data["computerName"],
        "os_info": os_info,
        "device_credential": data["deviceCredential"],
        "approval_status": data.get("approvalStatus", "approved"),
        "registered_at": utc_now_iso(),
    }
    save_json(state_path, state)
    print(f"[Agent] Registered successfully as {state['system_id']} ({state['computer_name']})")
    return state


def main() -> None:
    global _running

    parser = argparse.ArgumentParser(description="CyberMind Windows Lab Monitoring Agent")
    parser.add_argument("--config", default=DEFAULT_CONFIG_PATH, help="Path to config.json")
    parser.add_argument("--state", default=DEFAULT_STATE_PATH, help="Path to saved agent_state.json")
    parser.add_argument("--server", help="CyberMind backend URL (e.g. http://192.168.1.50:5000)")
    parser.add_argument("--device-id", dest="device_id", help="Assigned Demo PC ID (DEMO-PC-01 or DEMO-PC-02)")
    parser.add_argument("--token", help="One-time registration token from CyberMind dashboard")
    parser.add_argument("--register-only", action="store_true", help="Register device and exit")
    parser.add_argument("--once", action="store_true", help="Send one heartbeat/process check cycle and exit")
    parser.add_argument("--report-initial", action="store_true", help="Report already-open Chrome/Notepad on startup")
    parser.add_argument("--insecure-tls", action="store_true", help="Allow self-signed HTTPS certificates on LAN")
    args = parser.parse_args()

    cfg = load_json(args.config, {})
    state = load_json(args.state, {})

    server_url = (args.server or cfg.get("server_url") or state.get("server_url") or "").strip().rstrip("/")
    device_id = (args.device_id or cfg.get("device_id") or state.get("system_id") or "").strip().upper()
    token = (args.token or cfg.get("registration_token") or "").strip()
    verify_tls = False if args.insecure_tls else bool(cfg.get("verify_tls", True))
    hb_interval = max(3, int(cfg.get("heartbeat_interval_seconds", 5)))
    poll_interval = max(1, int(cfg.get("process_poll_interval_seconds", 2)))

    if not server_url or "REPLACE_WITH_MAIN_LAPTOP_LAN_IP" in server_url:
        print("[Agent] ERROR: server_url is not configured.")
        print("[Agent] Provide --server http://<MAIN_LAPTOP_LAN_IP>:5000 or edit config.json.")
        sys.exit(1)

    cached_os_info = get_windows_os_version()
    initial_local_ip = get_local_lan_ipv4(server_url)
    initial_hostname = get_hostname()

    print("==============================================================")
    print(f"CyberMind AI SOC - Windows Endpoint Agent v{AGENT_VERSION}")
    print(f"Device ID : {device_id or 'Pending registration'}")
    print(f"Hostname  : {initial_hostname}")
    print(f"Local IP  : {initial_local_ip}")
    print(f"OS        : {cached_os_info}")
    print(f"Backend   : {server_url}")
    print("Privacy   : Chrome & Notepad start/stop only (no keystrokes/files)")
    print("==============================================================")

    if token:
        state = enroll_device(server_url, device_id, token, verify_tls, args.state)
        # Remove used one-time token from config.json if present for hygiene
        if cfg.get("registration_token"):
            cfg["registration_token"] = ""
            cfg["server_url"] = server_url
            if device_id:
                cfg["device_id"] = device_id
            save_json(args.config, cfg)
        if args.register_only:
            return

    if not state.get("device_credential") or not state.get("system_id"):
        print("[Agent] ERROR: Device is not registered yet.")
        print("[Agent] Run with: python agent.py --device-id DEMO-PC-01 --token <TOKEN> --server http://<LAN_IP>:5000")
        sys.exit(1)

    active_system_id = state["system_id"]
    active_server = (args.server or state.get("server_url") or server_url).rstrip("/")
    os_info = state.get("os_info") or cached_os_info
    headers = {
        "Authorization": f"Bearer {state['device_credential']}",
        "x-workstation-id": active_system_id,
        "Content-Type": "application/json",
    }

    was_disconnected = False
    known_procs = poll_permitted_processes()

    def send_heartbeat() -> None:
        global _running
        nonlocal was_disconnected
        local_ip = get_local_lan_ipv4(active_server)
        try:
            disk = psutil.disk_usage(os.environ.get("SystemDrive", "C:") + "\\")
            disk_free_gb = round(disk.free / (1024 ** 3), 2)
        except Exception:
            disk_free_gb = None

        payload = {
            "cpuPercent": round(psutil.cpu_percent(interval=None), 1),
            "memoryPercent": round(psutil.virtual_memory().percent, 1),
            "diskFreeGb": disk_free_gb,
            "uptimeSeconds": int(max(0, time.time() - psutil.boot_time())),
            "agentHealth": "healthy",
            "agentVersion": AGENT_VERSION,
            "ipAddress": local_ip,
            "osInfo": os_info,
        }

        hb_url = urllib.parse.urljoin(active_server + "/", "api/agent/heartbeat")
        try:
            resp = requests.post(hb_url, json=payload, headers=headers, timeout=6, verify=verify_tls)
            if resp.status_code == 403:
                try:
                    code = resp.json().get("code", "")
                except Exception:
                    code = ""
                if code in ("DEVICE_DEACTIVATED", "DEVICE_REJECTED"):
                    print(f"[Agent] Device registration revoked/deactivated ({code}). Stopping agent.")
                    _running = False
                    return
                if code == "DEVICE_PENDING_APPROVAL":
                    print(f"[Agent] Waiting for administrator approval for {active_system_id}...")
                    return
            if resp.status_code == 401:
                print(f"[Agent] Device authentication revoked/invalid for {active_system_id}. Re-register with a new token.")
                _running = False
                return
            if 200 <= resp.status_code < 300:
                if was_disconnected:
                    print(f"[Agent] Reconnected to CyberMind backend ({active_system_id}).")
                    was_disconnected = False
                print(f"[Heartbeat] {active_system_id} ({get_hostname()} | {local_ip}) -> ONLINE")
            else:
                print(f"[Agent] Heartbeat HTTP {resp.status_code}: {resp.text[:200]}")
        except requests.RequestException as exc:
            was_disconnected = True
            print(f"[Agent] {format_connection_error(exc, active_server)} Retrying...")

    def send_events(events: list) -> None:
        nonlocal was_disconnected
        if not events:
            return
        tel_url = urllib.parse.urljoin(active_server + "/", "api/agent/telemetry")
        try:
            resp = requests.post(tel_url, json={"events": events}, headers=headers, timeout=6, verify=verify_tls)
            if 200 <= resp.status_code < 300:
                for ev in events:
                    print(f"[Event Sent] {active_system_id}: {ev['eventType']} ({ev['processName']}) @ {ev['timestamp']}")
            else:
                print(f"[Agent] Event upload failed HTTP {resp.status_code}: {resp.text[:200]}")
        except requests.RequestException as exc:
            was_disconnected = True
            print(f"[Agent] {format_connection_error(exc, active_server)}")

    def handle_shutdown(signum, _frame) -> None:
        global _running
        if not _running:
            return
        _running = False
        print("\n[Agent] Stopping agent and notifying CyberMind backend...")
        disc_url = urllib.parse.urljoin(active_server + "/", "api/agent/disconnect")
        try:
            requests.post(disc_url, json={}, headers=headers, timeout=3, verify=verify_tls)
            print("[Agent] Disconnect reported cleanly.")
        except requests.RequestException:
            print("[Agent] Could not notify backend during shutdown; server timeout will mark offline.")
        sys.exit(0)

    signal.signal(signal.SIGINT, handle_shutdown)
    signal.signal(signal.SIGTERM, handle_shutdown)
    if hasattr(signal, "SIGBREAK"):
        signal.signal(signal.SIGBREAK, handle_shutdown)

    # Initial heartbeat
    send_heartbeat()

    if args.report_initial and known_procs:
        now_iso = utc_now_iso()
        initial_events = [
            {
                "eventType": "PROCESS_STARTED",
                "eventCode": "PROC_START",
                "processName": proc_name,
                "label": MONITORED_PROCS[proc_name][0],
                "description": f"{MONITORED_PROCS[proc_name][0]} on {active_system_id}",
                "severity": "low",
                "timestamp": now_iso,
            }
            for proc_name in sorted(known_procs)
        ]
        send_events(initial_events)

    if args.once:
        return

    last_hb = time.monotonic()
    while _running:
        time.sleep(poll_interval)
        if not _running:
            break

        current_procs = poll_permitted_processes()
        now_iso = utc_now_iso()
        events_batch = []

        for proc_name, (start_label, stop_label) in MONITORED_PROCS.items():
            if proc_name in current_procs and proc_name not in known_procs:
                events_batch.append(
                    {
                        "eventType": "PROCESS_STARTED",
                        "eventCode": "PROC_START",
                        "processName": proc_name,
                        "label": start_label,
                        "description": f"{start_label} on {active_system_id}",
                        "severity": "low",
                        "timestamp": now_iso,
                    }
                )
            elif proc_name not in current_procs and proc_name in known_procs:
                events_batch.append(
                    {
                        "eventType": "PROCESS_STOPPED",
                        "eventCode": "PROC_STOP",
                        "processName": proc_name,
                        "label": stop_label,
                        "description": f"{stop_label} on {active_system_id}",
                        "severity": "low",
                        "timestamp": now_iso,
                    }
                )

        known_procs = current_procs
        if events_batch:
            send_events(events_batch)

        if time.monotonic() - last_hb >= hb_interval:
            send_heartbeat()
            last_hb = time.monotonic()


if __name__ == "__main__":
    main()
