import asyncio
import json
import os
import re
import edge_tts

BOOK_JSON = os.path.join(os.path.dirname(__file__), "..", "src", "data", "grammarBook.json")
OUT_FEMALE = os.path.join(os.path.dirname(__file__), "..", "public", "audio", "book_female")
OUT_MALE = os.path.join(os.path.dirname(__file__), "..", "public", "audio", "book_male")

os.makedirs(OUT_FEMALE, exist_ok=True)
os.makedirs(OUT_MALE, exist_ok=True)

FEMALE_VOICE = "en-US-JennyNeural"
MALE_VOICE = "en-US-GuyNeural"


def clean_for_tts(text: str) -> str:
    t = text.replace("✓", " ").replace("✗", " ").replace("•", " ").replace("*", " ")
    t = t.replace("→", ", becomes ").replace("—", ", ")
    t = re.sub(r"\s+", " ", t).strip()
    return t


async def gen_clip(sem, out_dir, fname, text, voice):
    path = os.path.join(out_dir, fname)
    if os.path.exists(path) and os.path.getsize(path) > 400:
        return
    cleaned = clean_for_tts(text)
    if not cleaned:
        return
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(cleaned, voice, rate="+5%")
                await comm.save(path)
                return
            except Exception:
                await asyncio.sleep(0.5 * (attempt + 1))


async def main():
    with open(BOOK_JSON, "r", encoding="utf-8") as f:
        chapters = json.load(f)

    tasks = []
    sem = asyncio.Semaphore(20)
    for ch in chapters:
        ch_id = ch["id"]
        lines = ch.get("bodyLines", [])
        for idx, line in enumerate(lines):
            fname = f"{ch_id}_{idx}.mp3"
            tasks.append(gen_clip(sem, OUT_FEMALE, fname, line, FEMALE_VOICE))
            tasks.append(gen_clip(sem, OUT_MALE, fname, line, MALE_VOICE))

    print(f"Generating {len(tasks)} neural MP3 clips (Female: Jenny, Male: Guy)...")
    await asyncio.gather(*tasks)
    print("Done generating all book audio clips!")


if __name__ == "__main__":
    asyncio.run(main())
