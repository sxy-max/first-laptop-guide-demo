from __future__ import annotations

import argparse
import difflib
import json
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path


@dataclass
class SrtItem:
    index: int
    start: float
    end: float
    text: str


def parse_time(value: str) -> float:
    match = re.match(r"(\d+):(\d+):(\d+)[,.](\d+)", value.strip())
    if not match:
        raise ValueError(f"Invalid SRT time: {value}")
    hours, minutes, seconds, millis = [int(part) for part in match.groups()]
    return hours * 3600 + minutes * 60 + seconds + millis / 1000


def parse_srt(path: Path) -> list[SrtItem]:
    raw = path.read_text(encoding="utf-8-sig")
    blocks = re.split(r"\n\s*\n", raw.replace("\r\n", "\n").strip())
    items: list[SrtItem] = []
    for block in blocks:
        lines = [line.strip() for line in block.splitlines() if line.strip()]
        if len(lines) < 2:
            continue
        index = int(lines[0]) if lines[0].isdigit() else len(items) + 1
        time_line = next((line for line in lines if "-->" in line), "")
        if not time_line:
            continue
        start_raw, end_raw = [part.strip() for part in time_line.split("-->", 1)]
        text_lines = lines[lines.index(time_line) + 1 :]
        items.append(SrtItem(index=index, start=parse_time(start_raw), end=parse_time(end_raw), text="".join(text_lines)))
    return items


PUNCT_MAP = str.maketrans(
    {
        ",": "，",
        ".": "。",
        "?": "？",
        "!": "！",
        ";": "；",
        ":": "：",
        "(": "（",
        ")": "）",
        "[": "【",
        "]": "】",
        '"': "",
        "'": "",
        "“": "",
        "”": "",
        "‘": "",
        "’": "",
    }
)


def clean_display_text(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = text.translate(PUNCT_MAP)
    text = re.sub(r"\s+", "", text)
    text = re.sub(r"，+", "，", text)
    text = re.sub(r"。+", "。", text)
    text = re.sub(r"([。！？；])+", lambda match: match.group(0)[0], text)
    text = re.sub(r"Hello(?=各位)", "Hello，", text, flags=re.IGNORECASE)
    text = re.sub(r"OK(?=那么|，|。)", "OK，", text, flags=re.IGNORECASE)
    text = re.sub(r"，+", "，", text)
    return text.strip()


def normalize_with_map(text: str) -> tuple[str, list[int]]:
    normalized_chars: list[str] = []
    index_map: list[int] = []
    for index, char in enumerate(text):
        char = unicodedata.normalize("NFKC", char).lower()
        if re.match(r"[\u4e00-\u9fffA-Za-z0-9]", char):
            normalized_chars.append(char)
            index_map.append(index)
    return "".join(normalized_chars), index_map


def build_old_text(items: list[SrtItem]) -> tuple[str, list[tuple[int, int]]]:
    parts: list[str] = []
    ranges: list[tuple[int, int]] = []
    cursor = 0
    for item in items:
        cleaned = clean_display_text(item.text)
        normalized, _ = normalize_with_map(cleaned)
        start = cursor
        parts.append(normalized)
        cursor += len(normalized)
        ranges.append((start, cursor))
    return "".join(parts), ranges


def build_position_mapper(old_text: str, corrected_text: str):
    matcher = difflib.SequenceMatcher(None, old_text, corrected_text, autojunk=False)
    opcodes = matcher.get_opcodes()
    mapped: list[int] = [0] * (len(old_text) + 1)

    for tag, i1, i2, j1, j2 in opcodes:
        old_len = max(1, i2 - i1)
        new_len = j2 - j1
        if tag == "insert":
            continue
        for pos in range(i1, i2 + 1):
            ratio = (pos - i1) / old_len
            mapped[pos] = int(round(j1 + ratio * new_len))

    last = 0
    for index, value in enumerate(mapped):
        if value == 0 and index > 0:
            mapped[index] = last
        else:
            mapped[index] = max(last, value)
            last = mapped[index]

    def mapper(position: int) -> int:
        position = max(0, min(len(mapped) - 1, position))
        return mapped[position]

    return mapper, matcher.ratio(), opcodes


def norm_to_display(norm_position: int, display_map: list[int], display_length: int, end: bool = False) -> int:
    if not display_map:
        return 0
    if norm_position <= 0:
        return 0
    if norm_position >= len(display_map):
        return display_length
    index = display_map[norm_position - 1 if end else norm_position]
    return min(display_length, index + (1 if end else 0))


def trim_edges(text: str) -> str:
    return text.strip("，。、；：")


def ratio(a: str, b: str) -> float:
    if not a or not b:
        return 0.0
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()


def build_subtitles(corrected_path: Path, srt_path: Path) -> tuple[list[dict], dict]:
    srt_items = parse_srt(srt_path)
    corrected_display = clean_display_text(corrected_path.read_text(encoding="utf-8"))
    corrected_norm, corrected_map = normalize_with_map(corrected_display)
    old_norm, old_ranges = build_old_text(srt_items)
    mapper, global_score, opcodes = build_position_mapper(old_norm, corrected_norm)

    subtitles: list[dict] = []
    anchors: list[dict] = []
    warnings: list[dict] = []
    previous_display_end = 0

    for item, (old_start, old_end) in zip(srt_items, old_ranges):
        corrected_start_norm = mapper(old_start)
        corrected_end_norm = mapper(old_end)
        if corrected_end_norm < corrected_start_norm:
            corrected_end_norm = corrected_start_norm

        display_start = norm_to_display(corrected_start_norm, corrected_map, len(corrected_display), end=False)
        display_end = norm_to_display(corrected_end_norm, corrected_map, len(corrected_display), end=True)
        display_start = max(previous_display_end, display_start)
        display_end = max(display_start, display_end)

        text = trim_edges(corrected_display[display_start:display_end])
        if not text:
            fallback_end = min(len(corrected_display), display_start + 12)
            text = trim_edges(corrected_display[display_start:fallback_end])
            display_end = fallback_end

        old_entry_norm, _ = normalize_with_map(clean_display_text(item.text))
        new_entry_norm, _ = normalize_with_map(text)
        score = ratio(old_entry_norm, new_entry_norm)

        anchor = {
            "srtIndex": item.index,
            "srtStart": round(item.start, 3),
            "srtEnd": round(item.end, 3),
            "correctedCharStart": display_start,
            "correctedCharEnd": display_end,
            "score": round(score, 4),
        }
        anchors.append(anchor)

        if score < 0.32:
            warnings.append(
                {
                    "type": "low_anchor_score",
                    **anchor,
                    "originalText": item.text,
                    "correctedText": text,
                }
            )
        if len(text) > 34:
            warnings.append(
                {
                    "type": "long_subtitle",
                    "srtIndex": item.index,
                    "length": len(text),
                    "text": text,
                }
            )

        subtitles.append({"start": round(item.start, 3), "end": round(item.end, 3), "text": text})
        previous_display_end = display_end

    report = {
        "algorithm": "global_sequence_matcher_anchor_projection",
        "globalScore": round(global_score, 4),
        "subtitleCount": len(subtitles),
        "anchorCount": len(anchors),
        "lowScoreCount": sum(1 for item in warnings if item["type"] == "low_anchor_score"),
        "longSubtitleCount": sum(1 for item in warnings if item["type"] == "long_subtitle"),
        "correctedDisplayLength": len(corrected_display),
        "correctedNormalizedLength": len(corrected_norm),
        "originalNormalizedLength": len(old_norm),
        "opcodeCount": len(opcodes),
        "anchors": anchors,
        "warnings": warnings,
    }
    return subtitles, report


def main() -> int:
    parser = argparse.ArgumentParser(description="Build subtitles.json from corrected transcript and original SRT using anchor alignment.")
    parser.add_argument("--corrected", default="data/corrected_transcript.txt")
    parser.add_argument("--srt", default="data/original_subtitles.srt")
    parser.add_argument("--out", default="data/subtitles.json")
    parser.add_argument("--report", default="data/subtitle_alignment_report.json")
    args = parser.parse_args()

    corrected_path = Path(args.corrected)
    srt_path = Path(args.srt)
    subtitles, report = build_subtitles(corrected_path, srt_path)

    Path(args.out).write_text(json.dumps(subtitles, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    Path(args.report).write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    status = "PASS" if report["lowScoreCount"] < len(subtitles) * 0.35 else "WARN"
    print(f"{status}: built {len(subtitles)} subtitles, globalScore={report['globalScore']}, lowScore={report['lowScoreCount']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
