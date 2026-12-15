"""One fixed water-only puzzle in the offline PyLabRobot Chatterbox simulator."""
import argparse
import asyncio
import contextlib
from importlib.metadata import version
import io
import json
from pathlib import Path
import sys

from pylabrobot.liquid_handling import LiquidHandler, LiquidHandlerChatterboxBackend
from pylabrobot.resources import (
    PLT_CAR_L5AC_A00, STARLetDeck, TIP_CAR_480_A00, cor_96_wellplate_360uL_Fb,
    hamilton_96_tiprack_1000uL_filter, set_tip_tracking, set_volume_tracking,
)

ROOT = Path(__file__).resolve().parent
INITIAL = {"A1": 120, "A2": 0, "A3": 0}
TARGET = {"A1": 60, "A2": 20, "A3": 40}
PROMPT = f"""Water split / task 01
You control three virtual wells containing only water. Volumes are in microliters.
Start: {json.dumps(INITIAL)}
Goal:  {json.dumps(TARGET)}
Return exactly two transfers from A1. Each can send a positive whole number of
microliters to A2 or A3. You cannot draw more than remains. The simulator handles
tips. Either order is allowed. Return only a JSON object with a single key
"transfers" containing an array of two objects. Each object has exactly two keys:
"to" (destination string) and "ul" (integer amount). No code or Markdown."""


def parse(raw):
    def unique(pairs):
        result = dict(pairs)
        if len(result) != len(pairs):
            raise ValueError("Duplicate JSON key.")
        return result

    if len(raw) > 4096:
        raise ValueError("Response exceeds 4096 characters.")
    plan = json.loads(raw, object_pairs_hook=unique)
    if not isinstance(plan, dict) or set(plan) != {"transfers"}:
        raise ValueError('Expected a JSON object with only "transfers".')
    moves = plan["transfers"]
    if not isinstance(moves, list) or len(moves) != 2:
        raise ValueError("Expected exactly two transfers.")
    for n, move in enumerate(moves, 1):
        if not isinstance(move, dict) or set(move) != {"to", "ul"}:
            raise ValueError(f"Transfer {n} must have only to and ul.")
        if move["to"] not in ("A2", "A3") or type(move["ul"]) is not int or move["ul"] <= 0:
            raise ValueError(f"Transfer {n} needs A2 or A3 and a positive integer ul.")
    return moves


async def simulate(moves):
    set_tip_tracking(True)
    set_volume_tracking(True)
    deck = STARLetDeck()
    lh = LiquidHandler(backend=LiquidHandlerChatterboxBackend(), deck=deck)
    tips = TIP_CAR_480_A00(name="tips")
    plates = PLT_CAR_L5AC_A00(name="plates")
    tips[0] = rack = hamilton_96_tiprack_1000uL_filter(name="rack")
    plates[0] = plate = cor_96_wellplate_360uL_Fb(name="virtual")
    deck.assign_child_resource(tips, rails=1)
    deck.assign_child_resource(plates, rails=9)
    for name, volume in INITIAL.items():
        plate.get_item(name).tracker.set_volume(volume)
    frames = []

    def record(action, well=None):
        volumes = {k: plate.get_item(k).tracker.get_used_volume() for k in INITIAL}
        head = lh.head[0]
        held = head.get_tip().tracker.get_used_volume() if head.has_tip else 0
        if sum(volumes.values()) + held != sum(INITIAL.values()):
            raise RuntimeError("Unexpected change in total tracked water.")
        frames.append(dict(action=action, well=well, wells=volumes, tip=head.has_tip, held_ul=held))

    await lh.setup()
    try:
        record("Start")
        for n, move in enumerate(moves, 1):
            ul, dest = move["ul"], move["to"]
            available = frames[-1]["wells"]["A1"]
            if ul > available:
                return frames, f"Transfer {n} requests more than the remaining {available:g} µL."
            await lh.pick_up_tips(rack[f"A{n}"])
            record("Pick up tip")
            await lh.aspirate(plate["A1"], vols=[ul])
            record(f"Draw {ul} µL from A1", "A1")
            await lh.dispense(plate[dest], vols=[ul])
            record(f"Deliver {ul} µL to {dest}", dest)
            await lh.discard_tips(allow_nonzero_volume=False)
            record("Discard tip")
        return frames, None
    finally:
        await lh.stop()


def grade(raw):
    log = io.StringIO()
    frames = []
    try:
        moves = parse(raw)
    except (ValueError, RecursionError) as exc:
        error = f"Invalid response. {exc}"
    else:
        with contextlib.redirect_stdout(log):
            frames, error = asyncio.run(simulate(moves))
    final = frames[-1]["wells"] if frames else INITIAL
    if not error and final != TARGET:
        error = "Incorrect volume in " + ", ".join(k for k in TARGET if final[k] != TARGET[k]) + "."
    result = dict(task="water-split-v1", sdk=version("pylabrobot"), backend="Chatterbox",
                  passed=error is None, score=int(error is None), error=error,
                  initial_ul=INITIAL, target_ul=TARGET, final_ul=final, frames=frames)
    return result, log.getvalue()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    inputs = cli.add_mutually_exclusive_group()
    inputs.add_argument("--prompt", action="store_true", help="Print the model task and exit")
    inputs.add_argument("--plan", help="JSON file or - for stdin. Defaults to reference.json")
    cli.add_argument("--out", type=Path, help="Write the run and offline replay to this directory")
    args = cli.parse_args()
    if args.prompt:
        print(PROMPT)
        return 0
    if args.plan == "-":
        raw = sys.stdin.read(4097)
    else:
        with Path(args.plan or ROOT / "reference.json").open(encoding="utf-8") as f:
            raw = f.read(4097)
    result, log = grade(raw)
    if args.out:
        out = args.out
        out.mkdir(exist_ok=True, parents=True)
        (out / "prompt.txt").write_text(PROMPT + "\n")
        (out / "response.txt").write_text(raw)
        (out / "sdk.log").write_text(log)
        (out / "result.json").write_text(json.dumps(result, indent=2) + "\n")
        template = (ROOT / "replay.html").read_text()
        data = json.dumps(result).replace("<", "\\u003c")
        (out / "index.html").write_text(template.replace("/*RUN_DATA*/null", data))
    print(json.dumps(result))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
