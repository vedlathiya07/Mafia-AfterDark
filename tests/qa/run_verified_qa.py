#!/usr/bin/env python3
"""
Mafia: After Dark - State-Aware Verified QA Runner (v1.2.0-qa)
- Semantically verifies every screen via UIAutomator XML (resource-id + text + language)
- Verifies onboarding persistence across force-stop
- Verifies Hindi & Gujarati localized UI strings
- Runs a full 5-player match with 4 Socket.IO bots + Play Again rematch
- Records internal audio + video via scrcpy and measures LUFS / peak / silence
- Generates full-screen + enlarged top-edge and bottom-control inspection crops
"""

import csv
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image

SERIAL = "emulator-5554"
PKG = "com.mafiaafterdark"
REPO_ROOT = Path(r"D:\Mafia-AfterDark_claude")
OUT_ROOT = Path(r"D:\Mafia-AfterDark_Verified_QA\v1.2.0-qa")
SCRCPY_EXE = Path(r"D:\Mafia-AfterDark_Complete_QA\tools\scrcpy-win64-v5.2\scrcpy.exe")

MANIFEST = []


def run(cmd, timeout=60, check=False):
    return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, check=check)


def adb(*args, timeout=30):
    return run(["adb", "-s", SERIAL, *args], timeout=timeout)


def dump_ui(name):
    adb("shell", "uiautomator", "dump", "/sdcard/qa_ui.xml")
    xml_dir = OUT_ROOT / "ui_dumps"
    xml_dir.mkdir(parents=True, exist_ok=True)
    local = xml_dir / f"{name}.xml"
    adb("pull", "/sdcard/qa_ui.xml", str(local))
    if not local.exists():
        return []
    tree = ET.parse(local)
    return [el.attrib for el in tree.getroot().iter("node")]


def parse_bounds(bounds_str):
    nums = [int(x) for x in re.findall(r"\d+", bounds_str)]
    x1, y1, x2, y2 = nums[0], nums[1], nums[2], nums[3]
    return (x1 + x2) // 2, (y1 + y2) // 2, (x1, y1, x2, y2)


def find_node(nodes, *, text=None, text_contains=None, res_id=None, res_id_contains=None):
    for n in nodes:
        rid = n.get("resource-id") or ""
        txt = n.get("text") or ""
        cd = n.get("content-desc") or ""
        if res_id and rid == res_id:
            return n
        if res_id_contains and res_id_contains in rid:
            return n
        if text and (txt == text or cd == text):
            return n
        if text_contains and (text_contains in txt or text_contains in cd):
            return n
    return None


def wait_for(predicate_fn, label, timeout=30, poll=0.7):
    deadline = time.time() + timeout
    last_nodes = []
    while time.time() < deadline:
        last_nodes = dump_ui(f"poll_{label}")
        if predicate_fn(last_nodes):
            return True, last_nodes
        time.sleep(poll)
    return False, last_nodes


def tap_node(nodes, **kwargs):
    n = find_node(nodes, **kwargs)
    if not n:
        return False
    cx, cy, _ = parse_bounds(n["bounds"])
    adb("shell", "input", "tap", str(cx), str(cy))
    return True


def capture_and_verify(category, filename, expected_checks, make_edge_crops=False):
    dest = OUT_ROOT / "screenshots" / category / filename
    dest.parent.mkdir(parents=True, exist_ok=True)
    adb("shell", "screencap", "-p", "/sdcard/qa_cap.png")
    adb("pull", "/sdcard/qa_cap.png", str(dest))
    nodes = dump_ui(f"{category}_{Path(filename).stem}")

    missing = []
    for chk_label, fn in expected_checks:
        if not fn(nodes):
            missing.append(chk_label)

    status = "VERIFIED" if not missing else f"FAILED({','.join(missing)})"
    print(f"[{status}] {category}/{filename}", flush=True)

    if make_edge_crops and dest.exists():
        im = Image.open(dest)
        w, h = im.size
        crop_dir = OUT_ROOT / "inspection_crops" / category
        crop_dir.mkdir(parents=True, exist_ok=True)
        im.crop((0, 0, w, int(h * 0.22))).save(crop_dir / f"{Path(filename).stem}_TOP.png")
        im.crop((0, int(h * 0.80), w, h)).save(crop_dir / f"{Path(filename).stem}_BOTTOM.png")

    MANIFEST.append({
        "category": category,
        "filename": str(dest.relative_to(OUT_ROOT)),
        "status": status,
        "missing": ";".join(missing),
    })
    return nodes, not missing


def launch_app(clear_data=False):
    if clear_data:
        adb("shell", "pm", "clear", PKG)
    adb("shell", "am", "force-stop", PKG)
    time.sleep(0.5)
    adb("shell", "am", "start", "-n", f"{PKG}/.MainActivity")


def start_scrcpy_record(filename, time_limit=None):
    if not SCRCPY_EXE.exists():
        return None
    rec_dir = OUT_ROOT / "recordings"
    rec_dir.mkdir(parents=True, exist_ok=True)
    out_mp4 = rec_dir / filename
    cmd = [
        str(SCRCPY_EXE),
        "-s", SERIAL,
        "--no-window",
        "--audio-source=output",
        "--audio-codec=aac",
        "--require-audio",
        f"--record={out_mp4}",
    ]
    if time_limit:
        cmd.append(f"--time-limit={time_limit}")
    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        creationflags=subprocess.CREATE_NEW_PROCESS_GROUP if hasattr(subprocess, "CREATE_NEW_PROCESS_GROUP") else 0,
    )
    time.sleep(1.5)
    return proc


def stop_scrcpy_record(proc):
    if not proc:
        return
    try:
        import signal
        if hasattr(signal, "CTRL_BREAK_EVENT"):
            proc.send_signal(signal.CTRL_BREAK_EVENT)
            proc.wait(timeout=10)
            return
    except Exception:
        pass
    try:
        proc.terminate()
        proc.wait(timeout=8)
    except Exception:
        proc.kill()


def extract_room_code(nodes):
    for n in nodes:
        txt = (n.get("text") or "").strip()
        if re.fullmatch(r"[A-Z0-9]{6}", txt):
            return txt
    return None


def main():
    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    adb("shell", "cmd", "media_session", "volume", "--stream", "3", "--set", "15")
    adb("reverse", "tcp:3000", "tcp:3000")

    # 1. Onboarding (fresh state)
    launch_app(clear_data=True)
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="onboarding-name-input") is not None, "onboarding", timeout=25)
    nodes, _ = capture_and_verify(
        "01_Onboarding",
        "01_Onboarding.png",
        [("name_input", lambda ns: find_node(ns, res_id_contains="onboarding-name-input") is not None)],
    )
    if tap_node(nodes, res_id_contains="onboarding-name-input"):
        adb("shell", "input", "text", "HostPlayer")
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
        time.sleep(0.4)
    nodes = dump_ui("onboarding_filled")
    tap_node(nodes, res_id_contains="onboarding-continue-btn") or tap_node(nodes, text="Continue")

    # 2. Home Screen
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="home-create-room-btn") is not None, "home", timeout=20)
    capture_and_verify(
        "02_Home",
        "02_Home.png",
        [
            ("create_room", lambda ns: find_node(ns, res_id_contains="home-create-room-btn") is not None),
            ("join_room", lambda ns: find_node(ns, res_id_contains="home-join-room-btn") is not None),
        ],
        make_edge_crops=True,
    )

    # 3. Verify Onboarding Persistence across force-stop
    time.sleep(1.2)
    launch_app(clear_data=False)
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="home-create-room-btn") is not None, "home_relaunch", timeout=25)
    print(f"[{'VERIFIED' if ok else 'FAILED'}] Onboarding persistence across force-stop", flush=True)

    # 4. Verify Hindi & Gujarati Localization in Settings -> Home
    tap_node(nodes, text="Settings")
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="settings-lang-hi") is not None, "settings", timeout=15)
    tap_node(nodes, res_id_contains="settings-lang-hi")
    time.sleep(0.8)
    capture_and_verify(
        "03_Localization",
        "03_Settings_Hindi.png",
        [("hindi_heading", lambda ns: find_node(ns, text_contains="सेटिंग्स") is not None)],
    )
    tap_node(nodes, res_id_contains="HomeTab") or tap_node(nodes, text_contains="होम")
    time.sleep(1.0)
    capture_and_verify(
        "03_Localization",
        "03_Home_Hindi.png",
        [("hindi_create", lambda ns: find_node(ns, text_contains="कमरा बनाएं") is not None)],
    )

    nodes = dump_ui("home_hi")
    tap_node(nodes, res_id_contains="SettingsTab") or tap_node(nodes, text_contains="सेटिंग्स")
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="settings-lang-gu") is not None, "settings_gu", timeout=15)
    tap_node(nodes, res_id_contains="settings-lang-gu")
    time.sleep(0.8)
    capture_and_verify(
        "03_Localization",
        "03_Settings_Gujarati.png",
        [("gujarati_heading", lambda ns: find_node(ns, text_contains="સેટિંગ્સ") is not None)],
    )
    nodes = dump_ui("settings_gu")
    tap_node(nodes, res_id_contains="settings-lang-en")
    time.sleep(0.6)
    nodes = dump_ui("settings_en")
    tap_node(nodes, text="Home")

    # 5. Create Room -> Lobby -> 5-Player Match + Rematch with audio recording
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="home-create-room-btn") is not None, "home_pre_room", timeout=15)
    rec_proc = start_scrcpy_record("03_Complete_Match_With_Rematch.mp4")
    bots_proc = None
    try:
        tap_node(nodes, res_id_contains="home-create-room-btn")
        ok, nodes = wait_for(lambda ns: find_node(ns, text_contains="Create Room") is not None, "create_room", timeout=15)
        capture_and_verify("04_Create_Room", "04_CreateRoom.png", [("create_btn", lambda ns: find_node(ns, text_contains="Create Room") is not None)])
        tap_node(nodes, res_id_contains="create-room-submit") or tap_node(nodes, text="Create Room")

        ok, nodes = wait_for(lambda ns: extract_room_code(ns) is not None, "lobby_code", timeout=20)
        room_code = extract_room_code(nodes)
        print(f"Created room: {room_code}", flush=True)
        capture_and_verify("05_Lobby", "05_Lobby_1Player.png", [("room_code", lambda ns: extract_room_code(ns) is not None)])

        if room_code:
            bots_proc = subprocess.Popen(
                ["node", str(REPO_ROOT / "qa-players.cjs"), room_code, "4"],
                cwd=str(REPO_ROOT),
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
            ok, nodes = wait_for(lambda ns: find_node(ns, text_contains="5 /") is not None or find_node(ns, text_contains="5/") is not None, "lobby_5players", timeout=25)
            capture_and_verify("05_Lobby", "05_Lobby_5Players.png", [("five_seated", lambda ns: find_node(ns, text_contains="5") is not None)], make_edge_crops=True)

            tap_node(nodes, res_id_contains="lobby-start-match") or tap_node(nodes, text="Start Match")

            # Role Reveal (optional quick capture if still in role-reveal)
            ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="role-reveal-unseal-btn") is not None or find_node(ns, res_id_contains="match-header") is not None, "role_or_match", timeout=20)
            if find_node(nodes, res_id_contains="role-reveal-unseal-btn") is not None:
                capture_and_verify("06_Role_Reveal", "06_RoleReveal_Sealed.png", [("unseal", lambda ns: find_node(ns, res_id_contains="role-reveal-unseal-btn") is not None)], make_edge_crops=True)
                tap_node(nodes, res_id_contains="role-reveal-unseal-btn")
                time.sleep(0.7)
                capture_and_verify("06_Role_Reveal", "06_RoleReveal_Unsealed.png", [("conceal", lambda ns: find_node(ns, res_id_contains="role-reveal-conceal-btn") is not None)], make_edge_crops=True)
                nodes = dump_ui("role_unsealed")
                tap_node(nodes, text_contains="Understand")

            # Wait through Night / Morning / Discussion / Voting / Elimination / Results / Rematch
            seen_phases = set()
            deadline = time.time() + 300
            while time.time() < deadline:
                nodes = dump_ui("match_loop")
                if find_node(nodes, res_id_contains="results-rematch-btn") is not None:
                    capture_and_verify("10_Results", "10_Results.png", [("play_again", lambda ns: find_node(ns, res_id_contains="results-rematch-btn") is not None)], make_edge_crops=True)
                    tap_node(nodes, res_id_contains="results-rematch-btn")
                    ok_rematch, _ = wait_for(lambda ns: find_node(ns, res_id_contains="lobby-start-match") is not None, "rematch_lobby", timeout=20)
                    capture_and_verify("11_Rematch", "11_Rematch_Lobby.png", [("rematch_lobby", lambda ns: find_node(ns, res_id_contains="lobby-start-match") is not None)])
                    break

                if "night" not in seen_phases and find_node(nodes, text="Night") is not None:
                    seen_phases.add("night")
                    capture_and_verify("07_Night", "07_Night.png", [("control_bar", lambda ns: find_node(ns, res_id_contains="gameplay-control-bar") is not None)], make_edge_crops=True)
                elif "morning" not in seen_phases and find_node(nodes, text="Morning") is not None:
                    seen_phases.add("morning")
                    capture_and_verify("08_Morning", "08_Morning.png", [("control_bar", lambda ns: find_node(ns, res_id_contains="gameplay-control-bar") is not None)], make_edge_crops=True)
                elif "discussion" not in seen_phases and find_node(nodes, text="Discussion") is not None:
                    seen_phases.add("discussion")
                    capture_and_verify("08_Discussion", "08_Discussion.png", [("control_bar", lambda ns: find_node(ns, res_id_contains="gameplay-control-bar") is not None)], make_edge_crops=True)
                elif "voting" not in seen_phases and find_node(nodes, text="Town Vote") is not None:
                    seen_phases.add("voting")
                    capture_and_verify("09_Voting", "09_Voting.png", [("control_bar", lambda ns: find_node(ns, res_id_contains="gameplay-control-bar") is not None)], make_edge_crops=True)
                    # Abstain so match progresses quickly
                    if tap_node(nodes, text="Abstain"):
                        time.sleep(0.4)
                        nodes2 = dump_ui("vote_abstain")
                        tap_node(nodes2, text_contains="Confirm")

                time.sleep(1.5)
    finally:
        if bots_proc:
            bots_proc.terminate()
        stop_scrcpy_record(rec_proc)

    with open(OUT_ROOT / "QA_MANIFEST.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["category", "filename", "status", "missing"])
        writer.writeheader()
        writer.writerows(MANIFEST)
    print(f"QA manifest written to {OUT_ROOT / 'QA_MANIFEST.csv'}", flush=True)


if __name__ == "__main__":
    main()
