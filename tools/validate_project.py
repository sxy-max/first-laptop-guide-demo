from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
REPORT_PATH = ROOT / "reports" / "validation_report.json"


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def normalize_list(data):
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        for key in ("items", "value", "subtitles", "timeline"):
            if isinstance(data.get(key), list):
                return data[key]
    return []


def run_node_module_eval(script: str) -> str:
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node.js is required to validate js/scenes.js")
    result = subprocess.run(
        [node, "--input-type=module", "-e", script],
        cwd=ROOT,
        text=True,
        encoding="utf-8",
        capture_output=True,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip() or "Node.js scene import failed")
    return result.stdout


def load_scenes():
    scene_path = ROOT / "js" / "scenes.js"
    script = f"""
      import {{ pathToFileURL }} from 'url';
      const mod = await import(pathToFileURL({json.dumps(str(scene_path))}).href);
      console.log(JSON.stringify(mod.scenes || []));
    """
    return json.loads(run_node_module_eval(script))


def get_audio_duration(path: Path) -> float | None:
    ffprobe = shutil.which("ffprobe")
    if not ffprobe or not path.exists():
        return None
    result = subprocess.run(
        [
            ffprobe,
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
        encoding="utf-8",
        capture_output=True,
        check=False,
    )
    if result.returncode != 0:
        return None
    try:
        return float(result.stdout.strip())
    except ValueError:
        return None


def scan_for_absolute_paths(errors: list[dict], warnings: list[dict]):
    text_files = [
        *ROOT.glob("*.html"),
        *ROOT.glob("*.bat"),
        *ROOT.glob("*.md"),
        *ROOT.glob("js/*.js"),
        *ROOT.glob("css/*.css"),
        *ROOT.glob("data/*.json"),
        *ROOT.glob("data/*.txt"),
        *ROOT.glob("data/*.srt"),
    ]
    absolute_path_pattern = re.compile(r"[A-Za-z]:\\Users\\")
    for path in text_files:
        try:
            text = path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        if absolute_path_pattern.search(text):
            errors.append({"type": "absolute_user_path", "file": str(path.relative_to(ROOT))})
        if re.search(r"(window\.open|location\.href)\s*\([^)]*voice\.(mp3|m4a)", text):
            errors.append({"type": "audio_url_navigation", "file": str(path.relative_to(ROOT))})
        if re.search(r"<a[^>]+href=[\"'][^\"']*voice\.(mp3|m4a)", text, re.IGNORECASE):
            warnings.append({"type": "audio_download_link", "file": str(path.relative_to(ROOT))})


def validate_required_files(errors: list[dict]):
    required = [
        "index.html",
        "README.md",
        "run_preview.bat",
        "serve_with_range.py",
        "css/style.css",
        "js/main.js",
        "js/scenes.js",
        "js/timeline.js",
        "js/player.js",
        "data/corrected_transcript.txt",
        "data/original_subtitles.srt",
        "data/subtitles.json",
        "data/visualTimeline.json",
        "tools/build_subtitles.py",
    ]
    for relative in required:
        if not (ROOT / relative).exists():
            errors.append({"type": "missing_required_file", "file": relative})


def validate_timeline(scenes, timeline, errors: list[dict], warnings: list[dict]):
    scene_ids = {scene.get("id") for scene in scenes}
    scene_by_id = {scene.get("id"): scene for scene in scenes}
    seen_times: set[str] = set()
    previous_time = -1.0
    scene_coverage: set[str] = set()

    for index, item in enumerate(timeline):
        time = float(item.get("time", 0))
        scene_id = item.get("sceneId")
        if not scene_id and isinstance(item.get("scene"), int) and item["scene"] < len(scenes):
            scene_id = scenes[item["scene"]].get("id")
        if scene_id not in scene_ids:
            errors.append({"type": "unknown_scene_id", "index": index, "sceneId": scene_id})
            continue
        scene_coverage.add(scene_id)
        if time < previous_time:
            errors.append({"type": "timeline_time_goes_back", "index": index, "time": time, "previous": previous_time})
        time_key = f"{time:.3f}"
        if time_key in seen_times:
            warnings.append({"type": "duplicate_timeline_time", "index": index, "time": time})
        seen_times.add(time_key)
        previous_time = time

        if not isinstance(item.get("step"), (int, float)):
            errors.append({"type": "invalid_step", "index": index, "step": item.get("step")})

        if item.get("caseVisible"):
            case_ids = {case.get("id") for case in scene_by_id.get(scene_id, {}).get("cases", [])}
            if item.get("caseId") not in case_ids:
                errors.append({"type": "unknown_case_id", "index": index, "sceneId": scene_id, "caseId": item.get("caseId")})

    missing = sorted(scene_ids - scene_coverage)
    for scene_id in missing:
        warnings.append({"type": "scene_has_no_timeline_anchor", "sceneId": scene_id})


def validate_subtitles(subtitles, errors: list[dict], warnings: list[dict]):
    previous = None
    for index, item in enumerate(subtitles):
        start = float(item.get("start", -1))
        end = float(item.get("end", -1))
        text = str(item.get("text", "")).strip()
        if not text:
            errors.append({"type": "empty_subtitle", "index": index})
        if end <= start:
            errors.append({"type": "invalid_subtitle_time", "index": index, "start": start, "end": end})
        if len(text) > 34:
            warnings.append({"type": "long_subtitle", "index": index, "length": len(text), "text": text})
        if previous:
            if start < previous["end"] - 0.05:
                warnings.append({"type": "subtitle_overlap", "index": index, "previous": previous["index"]})
            gap = start - previous["end"]
            if gap > 3.5:
                warnings.append({"type": "long_subtitle_gap", "index": index, "gap": round(gap, 3)})
        previous = {"index": index, "end": end}


def validate_alignment_report(warnings: list[dict]):
    path = ROOT / "data" / "subtitle_alignment_report.json"
    if not path.exists():
        return
    report = read_json(path)
    if report.get("globalScore", 0) < 0.9:
        warnings.append({"type": "low_global_alignment_score", "globalScore": report.get("globalScore")})
    if report.get("lowScoreCount", 0) > max(3, report.get("subtitleCount", 0) * 0.05):
        warnings.append({"type": "many_low_score_subtitle_anchors", "lowScoreCount": report.get("lowScoreCount")})


def validate_audio_duration(timeline, subtitles, warnings: list[dict]):
    audio_path = ROOT / "assets" / "audio" / "voice.mp3"
    duration = get_audio_duration(audio_path)
    if duration is None:
        warnings.append({"type": "audio_duration_check_skipped", "file": "assets/audio/voice.mp3"})
        return None
    last_timeline = max((float(item.get("time", 0)) for item in timeline), default=0)
    last_subtitle = max((float(item.get("end", 0)) for item in subtitles), default=0)
    if last_timeline > duration + 2:
        warnings.append({"type": "timeline_exceeds_audio", "lastTimeline": round(last_timeline, 3), "duration": round(duration, 3)})
    if last_subtitle > duration + 2:
        warnings.append({"type": "subtitles_exceed_audio", "lastSubtitle": round(last_subtitle, 3), "duration": round(duration, 3)})
    if duration - max(last_timeline, last_subtitle) > 90:
        warnings.append({"type": "audio_has_long_tail_after_last_anchor", "tail": round(duration - max(last_timeline, last_subtitle), 3)})
    return duration


def main() -> int:
    errors: list[dict] = []
    warnings: list[dict] = []

    validate_required_files(errors)
    scan_for_absolute_paths(errors, warnings)

    try:
        scenes = load_scenes()
    except Exception as exc:
        scenes = []
        errors.append({"type": "scene_import_failed", "message": str(exc)})

    timeline = normalize_list(read_json(ROOT / "data" / "visualTimeline.json")) if (ROOT / "data" / "visualTimeline.json").exists() else []
    subtitles = normalize_list(read_json(ROOT / "data" / "subtitles.json")) if (ROOT / "data" / "subtitles.json").exists() else []

    if scenes and timeline:
        validate_timeline(scenes, timeline, errors, warnings)
    if subtitles:
        validate_subtitles(subtitles, errors, warnings)

    validate_alignment_report(warnings)
    audio_duration = validate_audio_duration(timeline, subtitles, warnings)

    report = {
        "status": "PASS" if not errors else "FAIL",
        "root": str(ROOT),
        "counts": {
            "scenes": len(scenes),
            "timelineItems": len(timeline),
            "subtitles": len(subtitles),
            "errors": len(errors),
            "warnings": len(warnings),
        },
        "audioDuration": round(audio_duration, 3) if audio_duration else None,
        "errors": errors,
        "warnings": warnings,
    }
    REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"{report['status']}: {len(errors)} error(s), {len(warnings)} warning(s)")
    print(f"report: {REPORT_PATH}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
