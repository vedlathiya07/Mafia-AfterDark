#!/usr/bin/env python3
"""
Captures remaining secondary screens (RoleLibrary, Profile, HowToPlay, JoinRoom, Home_Hindi)
and a fast-paced 5-player match through Night -> Voting -> Results -> Play Again Rematch.
"""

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


def adb(*args, timeout=30):
    return subprocess.run(["adb", "-s", SERIAL, *args], capture_output=True, text=True, timeout=timeout)


def dump_ui(name):
    adb("shell", "uiautomator", "dump", "/sdcard/qa_ui2.xml")
    xml_dir = OUT_ROOT / "ui_dumps"
    xml_dir.mkdir(parents=True, exist_ok=True)
    local = xml_dir / f"{name}.xml"
    adb("pull", "/sdcard/qa_ui2.xml", str(local))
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


def tap_node(nodes, **kwargs):
    n = find_node(nodes, **kwargs)
    if not n:
        return False
    cx, cy = parse_bounds(n["bounds"])
    adb("shell", "input", "tap", str(cx), str(cy))
    return True


def cap(category, filename, crops=False):
    dest = OUT_ROOT / "screenshots" / category / filename
    dest.parent.mkdir(parents=True, exist_ok=True)
    adb("shell", "screencap", "-p", "/sdcard/qa_cap2.png")
    adb("pull", "/sdcard/qa_cap2.png", str(dest))
    if crops and dest.exists():
        im = Image.open(dest)
        w, h = im.size
        cdir = OUT_ROOT / "inspection_crops" / category
        cdir.mkdir(parents=True, exist_ok=True)
        im.crop((0, 0, w, int(h * 0.22))).save(cdir / f"{Path(filename).stem}_TOP.png")
        im.crop((0, int(h * 0.80), w, h)).save(cdir / f"{Path(filename).stem}_BOTTOM.png")
    print(f"[CAPTURED] {category}/{filename}", flush=True)


def main():
    adb("shell", "am", "force-stop", PKG)
    time.sleep(0.4)
    adb("shell", "am", "start", "-n", f"{PKG}/.MainActivity")
    time.sleep(4.0)

    # Secondary screens from Home
    nodes = dump_ui("sec_home")
    if tap_node(nodes, res_id_contains="home-how-to-play-btn") or tap_node(nodes, text_contains="How to Play"):
        time.sleep(1.0)
        cap("12_Secondary", "12_HowToPlay.png")
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
        time.sleep(0.8)

    nodes = dump_ui("sec_home2")
    if tap_node(nodes, res_id_contains="home-join-room-btn") or tap_node(nodes, text_contains="Join Room"):
        time.sleep(1.0)
        cap("12_Secondary", "12_JoinRoom.png")
        adb("shell", "input", "keyevent", "KEYCODE_BACK")
        time.sleep(0.8)

    nodes = dump_ui("sec_home3")
    if tap_node(nodes, text_contains="Role Library") or tap_node(nodes, text="Roles"):
        time.sleep(1.0)
        cap("12_Secondary", "12_RoleLibrary.png")

    nodes = dump_ui("sec_roles")
    if tap_node(nodes, text="Profile"):
        time.sleep(1.0)
        cap("12_Secondary", "12_Profile.png")

    # Home Hindi verification
    nodes = dump_ui("sec_profile")
    if tap_node(nodes, text="Settings"):
        time.sleep(0.8)
        nodes = dump_ui("sec_settings")
        tap_node(nodes, res_id_contains="settings-lang-hi")
        time.sleep(0.8)
        # Tap bottom-left Home tab (x=135, y=2270 on 1080x2400)
        adb("shell", "input", "tap", "135", "2270")
        time.sleep(1.0)
        nodes_hi = dump_ui("sec_home_hi")
        has_hi = find_node(nodes_hi, text_contains="कमरा बनाएं") is not None
        print(f"[{'VERIFIED' if has_hi else 'FAILED'}] Home Hindi localized", flush=True)
        cap("03_Localization", "03_Home_Hindi.png")
        # Restore English
        adb("shell", "input", "tap", "945", "2270")
        time.sleep(0.8)
        nodes = dump_ui("sec_settings_en")
        tap_node(nodes, res_id_contains="settings-lang-en")
        time.sleep(0.5)
        adb("shell", "input", "tap", "135", "2270")
        time.sleep(0.8)

    # Create room -> 5-player match -> capture Night, Voting, Results, Rematch
    nodes = dump_ui("pre_create")
    tap_node(nodes, res_id_contains="home-create-room-btn")
    time.sleep(1.2)
    nodes = dump_ui("create_screen")
    tap_node(nodes, res_id_contains="create-room-submit")
    time.sleep(2.5)
    nodes = dump_ui("lobby1")
    room_code = None
    for n in nodes:
        t = (n.get("text") or "").strip()
        if re.fullmatch(r"[A-Z0-9]{6}", t):
            room_code = t
            break
    print(f"Room code: {room_code}", flush=True)
    if not room_code:
        return

    bots = subprocess.Popen(["node", str(REPO_ROOT / "qa-players.cjs"), room_code, "4"], cwd=str(REPO_ROOT), stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    try:
        for _ in range(25):
            nodes = dump_ui("wait_lobby5")
            if find_node(nodes, text_contains="5 /") is not None:
                break
            time.sleep(0.8)
        tap_node(nodes, res_id_contains="lobby-start-match")

        seen = set()
        deadline = time.time() + 420
        while time.time() < deadline:
            nodes = dump_ui("loop2")
            if find_node(nodes, res_id_contains="results-rematch-btn") is not None:
                cap("10_Results", "10_Results.png", crops=True)
                tap_node(nodes, res_id_contains="results-rematch-btn")
                time.sleep(2.5)
                cap("11_Rematch", "11_Rematch_Lobby.png", crops=True)
                break
            if "night" not in seen and find_node(nodes, text="Night") is not None:
                seen.add("night")
                cap("07_Night", "07_Night.png", crops=True)
            elif "morning" not in seen and find_node(nodes, text="Morning") is not None:
                seen.add("morning")
                cap("08_Morning", "08_Morning.png", crops=True)
            elif "voting" not in seen and find_node(nodes, text="Town Vote") is not None:
                seen.add("voting")
                cap("09_Voting", "09_Voting.png", crops=True)
                if tap_node(nodes, text="Abstain"):
                    time.sleep(0.4)
                    n2 = dump_ui("abstain2")
                    tap_node(n2, text_contains="Confirm")
            time.sleep(1.5)
    finally:
        bots.terminate()


if __name__ == "__main__":
    main()
