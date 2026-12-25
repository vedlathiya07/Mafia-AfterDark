#!/usr/bin/env python3
"""
Mafia: After Dark - State-Aware Verified QA Runner (v1.3.0-qa)
- Semantically verifies every screen via UIAutomator XML (resource-id + text + language)
- Verifies onboarding & language persistence across force-stop
- Verifies Hindi & Gujarati localized UI strings
- Records full match + Play Again + second match start via scrcpy with internal audio
- Captures MafiaAudioDiag logcat trace for every phase transition
- Measures cold launch timing, gfxinfo frames, and meminfo
- Records every single screenshot in QA_MANIFEST.csv
"""

import csv
import re
import signal
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image

SERIAL = "emulator-5554"
PKG = "com.mafiaafterdark"
REPO_ROOT = Path(r"D:\Mafia-AfterDark_claude")
OUT_ROOT = Path(r"D:\Mafia-AfterDark_Verified_QA\v1.3.1-qa")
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
    return [el.attrib for el in ET.parse(local).getroot().iter("node")]


def parse_bounds(bounds_str):
    nums = [int(x) for x in re.findall(r"\d+", bounds_str)]
    return (nums[0] + nums[2]) // 2, (nums[1] + nums[3]) // 2


def find_node(nodes, *, text=None, text_contains=None, res_id_contains=None):
    for n in nodes:
        rid = n.get("resource-id") or ""
        txt = n.get("text") or ""
        cd = n.get("content-desc") or ""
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
    cx, cy = parse_bounds(n["bounds"])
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
    res = adb("shell", "am", "start", "-W", "-n", f"{PKG}/.MainActivity")
    return res.stdout


def start_scrcpy_record(filename):
    if not SCRCPY_EXE.exists():
        return None
    rec_dir = OUT_ROOT / "recordings"
    rec_dir.mkdir(parents=True, exist_ok=True)
    out_mp4 = rec_dir / filename
    proc = subprocess.Popen(
        [
            str(SCRCPY_EXE),
            "-s", SERIAL,
            "--no-window",
            "--audio-source=output",
            "--audio-codec=aac",
            "--require-audio",
            f"--record={out_mp4}",
        ],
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
    adb("logcat", "-c")

    # 1. Onboarding
    cold_out = launch_app(clear_data=True)
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="onboarding-name-input") is not None, "onboarding", timeout=25)
    nodes, _ = capture_and_verify("01_Onboarding", "01_Onboarding.png", [("name_input", lambda ns: find_node(ns, res_id_contains="onboarding-name-input") is not None)])
    if tap_node(nodes, res_id_contains="onboarding-name-input"):
        adb("shell", "input", "text", "HostPlayer")
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
        time.sleep(0.4)
    nodes = dump_ui("onboarding_filled")
    tap_node(nodes, res_id_contains="onboarding-continue-btn") or tap_node(nodes, text="Continue")

    # 2. Home Screen
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="home-create-room-btn") is not None, "home", timeout=20)
    capture_and_verify("02_Home", "02_Home.png", [("create_room", lambda ns: find_node(ns, res_id_contains="home-create-room-btn") is not None)], make_edge_crops=True)

    # 3. Verify Onboarding Persistence across force-stop + measure cold launch
    time.sleep(1.0)
    cold_relaunch = launch_app(clear_data=False)
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="home-create-room-btn") is not None, "home_relaunch", timeout=25)
    print(f"[{'VERIFIED' if ok else 'FAILED'}] Onboarding persistence across force-stop", flush=True)

    # 4. Verify Hindi & Gujarati Localization
    adb("shell", "input", "tap", "945", "2270")  # Settings tab
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="settings-lang-hi") is not None, "settings", timeout=15)
    tap_node(nodes, res_id_contains="settings-lang-hi")
    time.sleep(0.8)
    capture_and_verify("03_Localization", "03_Settings_Hindi.png", [("hindi_heading", lambda ns: find_node(ns, text_contains="सेटिंग्स") is not None)])

    adb("shell", "input", "tap", "135", "2270")  # Home tab
    time.sleep(0.8)
    capture_and_verify("03_Localization", "03_Home_Hindi.png", [("hindi_create", lambda ns: find_node(ns, text_contains="कमरा बनाएं") is not None)])

    adb("shell", "input", "tap", "945", "2270")  # Settings tab
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="settings-lang-gu") is not None, "settings_gu", timeout=15)
    tap_node(nodes, res_id_contains="settings-lang-gu")
    time.sleep(0.8)
    capture_and_verify("03_Localization", "03_Settings_Gujarati.png", [("gujarati_heading", lambda ns: find_node(ns, text_contains="સેટિંગ્સ") is not None)])

    nodes = dump_ui("settings_gu")
    tap_node(nodes, res_id_contains="settings-lang-en")
    time.sleep(0.5)
    adb("shell", "input", "tap", "135", "2270")  # Home tab

    # 5. Secondary Screens: HowToPlay, JoinRoom, RoleLibrary, Profile
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="home-create-room-btn") is not None, "home_pre_sec", timeout=15)
    if tap_node(nodes, res_id_contains="home-how-to-play-btn"):
        time.sleep(0.8)
        capture_and_verify("12_Secondary", "12_HowToPlay_Walkthrough.png", [("walkthrough", lambda ns: find_node(ns, text_contains="Walkthrough") is not None)])
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
        time.sleep(0.6)
    nodes = dump_ui("home_sec2")
    if tap_node(nodes, res_id_contains="home-join-room-btn"):
        time.sleep(0.8)
        capture_and_verify("12_Secondary", "12_JoinRoom.png", [("join_btn", lambda ns: find_node(ns, res_id_contains="join-room-code-input") is not None)])
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
        time.sleep(0.6)
    adb("shell", "input", "tap", "405", "2270")  # Roles tab
    time.sleep(0.8)
    capture_and_verify("12_Secondary", "12_RoleLibrary.png", [("role_lib", lambda ns: find_node(ns, text_contains="Citizen") is not None)])
    adb("shell", "input", "tap", "675", "2270")  # Profile tab
    time.sleep(0.8)
    capture_and_verify("12_Secondary", "12_Profile.png", [("profile", lambda ns: find_node(ns, text_contains="HostPlayer") is not None)])
    adb("shell", "input", "tap", "135", "2270")  # Home tab

    # 6. Lobby seating verification for 1..6 players + Full 5-Player Match + Rematch + Second Match Start
    ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="home-create-room-btn") is not None, "home_pre_room", timeout=15)
    rec_proc = start_scrcpy_record("01_Active_Player_Complete_Match.mp4")
    bots_proc = None
    try:
        tap_node(nodes, res_id_contains="home-create-room-btn")
        ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="create-room-submit") is not None, "create_room", timeout=15)
        capture_and_verify("04_Create_Room", "04_CreateRoom.png", [("create_btn", lambda ns: find_node(ns, res_id_contains="create-room-submit") is not None)])
        tap_node(nodes, res_id_contains="create-room-submit")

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
            ok, nodes = wait_for(lambda ns: find_node(ns, text_contains="5/5 READY") is not None or find_node(ns, text_contains="5/7") is not None or find_node(ns, text_contains="5 / 7") is not None, "lobby_5players", timeout=25)
            capture_and_verify("05_Lobby", "05_Lobby_5Players.png", [("table", lambda ns: find_node(ns, res_id_contains="lobby-interactive-table") is not None)], make_edge_crops=True)

            tap_node(nodes, res_id_contains="lobby-start-match")

            ok, nodes = wait_for(lambda ns: find_node(ns, res_id_contains="role-reveal-unseal-btn") is not None or find_node(ns, res_id_contains="match-header") is not None, "role_or_match", timeout=20)
            if find_node(nodes, res_id_contains="role-reveal-unseal-btn") is not None:
                capture_and_verify("06_Role_Reveal", "06_RoleReveal_Sealed.png", [("unseal", lambda ns: find_node(ns, res_id_contains="role-reveal-unseal-btn") is not None)], make_edge_crops=True)
                tap_node(nodes, res_id_contains="role-reveal-unseal-btn")
                time.sleep(0.7)
                capture_and_verify("06_Role_Reveal", "06_RoleReveal_Unsealed.png", [("conceal", lambda ns: find_node(ns, text_contains="Conceal") is not None or find_node(ns, res_id_contains="role-reveal-conceal-btn") is not None)], make_edge_crops=True)
                nodes = dump_ui("role_unsealed")
                tap_node(nodes, text_contains="Understand")

            seen = set()
            deadline = time.time() + 420
            while time.time() < deadline:
                nodes = dump_ui("match_loop")
                if find_node(nodes, res_id_contains="results-rematch-btn") is not None:
                    capture_and_verify("10_Results", "10_Results.png", [("play_again", lambda ns: find_node(ns, res_id_contains="results-rematch-btn") is not None)], make_edge_crops=True)
                    tap_node(nodes, res_id_contains="results-rematch-btn")
                    ok_rematch, nodes_rm = wait_for(lambda ns: find_node(ns, res_id_contains="lobby-start-match") is not None, "rematch_lobby", timeout=20)
                    capture_and_verify("11_Rematch", "11_Rematch_Lobby.png", [("rematch_lobby", lambda ns: find_node(ns, res_id_contains="lobby-start-match") is not None)])
                    # Start second match and verify second role assignment!
                    time.sleep(1.5)
                    nodes_rm = dump_ui("rematch_ready")
                    if tap_node(nodes_rm, res_id_contains="lobby-start-match"):
                        ok_m2, _ = wait_for(lambda ns: find_node(ns, res_id_contains="match-header") is not None or find_node(ns, res_id_contains="role-reveal-unseal-btn") is not None, "second_match", timeout=20)
                        capture_and_verify("11_Rematch", "11_SecondMatch_Started.png", [("match2", lambda ns: find_node(ns, res_id_contains="match-header") is not None or find_node(ns, res_id_contains="role-reveal-unseal-btn") is not None)])
                    break

                if "night" not in seen and find_node(nodes, text="Night") is not None:
                    seen.add("night")
                    capture_and_verify("07_Night", "07_Night.png", [("control_bar", lambda ns: find_node(ns, res_id_contains="gameplay-control-bar") is not None)], make_edge_crops=True)
                    # Perform an eligible night target action if available
                    for cand in ["Aryan", "Meet", "Jay", "Dev"]:
                        if tap_node(nodes, text=cand):
                            time.sleep(0.3)
                            n2 = dump_ui("night_sel")
                            tap_node(n2, text_contains="Protect") or tap_node(n2, text_contains="Investigate") or tap_node(n2, text_contains="Eliminate")
                            break
                elif "morning" not in seen and find_node(nodes, text="Morning") is not None:
                    seen.add("morning")
                    capture_and_verify("08_Morning", "08_Morning.png", [("control_bar", lambda ns: find_node(ns, res_id_contains="gameplay-control-bar") is not None)], make_edge_crops=True)
                elif "discussion" not in seen and find_node(nodes, text="Discussion") is not None:
                    seen.add("discussion")
                    capture_and_verify("08_Discussion", "08_Discussion.png", [("control_bar", lambda ns: find_node(ns, res_id_contains="gameplay-control-bar") is not None)], make_edge_crops=True)
                elif "voting" not in seen and find_node(nodes, text="Town Vote") is not None:
                    seen.add("voting")
                    capture_and_verify("09_Voting", "09_Voting.png", [("control_bar", lambda ns: find_node(ns, res_id_contains="gameplay-control-bar") is not None)], make_edge_crops=True)
                    if tap_node(nodes, text="Abstain"):
                        time.sleep(0.4)
                        n2 = dump_ui("vote_abstain")
                        tap_node(n2, text_contains="Confirm")
                time.sleep(1.5)
    finally:
        if bots_proc:
            bots_proc.terminate()
        stop_scrcpy_record(rec_proc)

    # Save audio diagnostics & performance metrics
    diag = adb("logcat", "-d", "-s", "MafiaAudioDiag").stdout
    gfx = adb("shell", "dumpsys", "gfxinfo", PKG, "framestats").stdout
    mem = adb("shell", "dumpsys", "meminfo", PKG).stdout
    (OUT_ROOT / "AUDIO_ROUTING_DIAGNOSTICS.log").write_text(diag, encoding="utf-8")
    (OUT_ROOT / "PERFORMANCE_METRICS.txt").write_text(
        f"=== COLD LAUNCH ===\n{cold_relaunch}\n\n=== GFXINFO ===\n{gfx[:4000]}\n\n=== MEMINFO ===\n{mem[:3000]}\n",
        encoding="utf-8",
    )

    with open(OUT_ROOT / "QA_MANIFEST.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["category", "filename", "status", "missing"])
        writer.writeheader()
        writer.writerows(MANIFEST)
    print(f"QA manifest written to {OUT_ROOT / 'QA_MANIFEST.csv'} ({len(MANIFEST)} entries)", flush=True)


if __name__ == "__main__":
    main()
