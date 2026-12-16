import json
import os
import re
import pymupdf

PDF_PATH = r"d:\english-grammar-a-complete-guide.pdf"
OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "src", "data", "grammarBook.json")

CHAPTER_DEFS = [
    {"id": "intro", "num": 0, "part": "المقدمة", "titleEn": "Introduction — How to Use This Book", "titleAr": "مقدمة: كيف تستخدم هذا الكتاب", "start": 5, "end": 8},
    {"id": "ch1", "num": 1, "part": "Part I — أساسيات القواعد", "titleEn": "Chapter 1 — How English Grammar Works", "titleAr": "الفصل 1: كيف تعمل قواعد الإنجليزية", "start": 10, "end": 22},
    {"id": "ch2", "num": 2, "part": "Part I — أساسيات القواعد", "titleEn": "Chapter 2 — The Parts of Speech", "titleAr": "الفصل 2: أقسام الكلام", "start": 23, "end": 34},
    {"id": "ch3", "num": 3, "part": "Part I — أساسيات القواعد", "titleEn": "Chapter 3 — Sentence Structure & Word Order", "titleAr": "الفصل 3: بناء الجملة وترتيب الكلمات", "start": 35, "end": 45},
    {"id": "ch4", "num": 4, "part": "Part II — الأسماء والأدوات والضمائر", "titleEn": "Chapter 4 — Nouns: Countable, Uncountable & Plurals", "titleAr": "الفصل 4: الأسماء المعدودة وغير المعدودة والجمع", "start": 47, "end": 59},
    {"id": "ch5", "num": 5, "part": "Part II — الأسماء والأدوات والضمائر", "titleEn": "Chapter 5 — Articles: a, an, the & the Zero Article", "titleAr": "الفصل 5: أدوات النكرة والمعرفة (a, an, the)", "start": 60, "end": 71},
    {"id": "ch6", "num": 6, "part": "Part II — الأسماء والأدوات والضمائر", "titleEn": "Chapter 6 — Determiners & Quantifiers", "titleAr": "الفصل 6: المحددات ومحددات الكمية", "start": 72, "end": 84},
    {"id": "ch7", "num": 7, "part": "Part II — الأسماء والأدوات والضمائر", "titleEn": "Chapter 7 — Pronouns & Possessives", "titleAr": "الفصل 7: الضمائر والملكية", "start": 85, "end": 94},
    {"id": "ch8", "num": 8, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 8 — The Present Tenses", "titleAr": "الفصل 8: أزمنة المضارع (البسيط والمستمر)", "start": 96, "end": 108},
    {"id": "ch9", "num": 9, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 9 — The Past Tenses", "titleAr": "الفصل 9: أزمنة الماضي و used to / would", "start": 109, "end": 121},
    {"id": "ch10", "num": 10, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 10 — The Perfect Tenses & Aspect", "titleAr": "الفصل 10: الأزمنة التامة (Present & Past Perfect)", "start": 122, "end": 131},
    {"id": "ch11", "num": 11, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 11 — Talking About the Future", "titleAr": "الفصل 11: التحدث عن المستقبل", "start": 132, "end": 144},
    {"id": "ch12", "num": 12, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 12 — The English Tense System: Putting It All Together", "titleAr": "الفصل 12: نظام الأزمنة الإنجليزية بالكامل", "start": 145, "end": 155},
    {"id": "ch13", "num": 13, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 13 — Modal Verbs", "titleAr": "الفصل 13: الأفعال الناقصة (Modals)", "start": 156, "end": 167},
    {"id": "ch14", "num": 14, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 14 — The Passive Voice", "titleAr": "الفصل 14: المبني للمجهول (Passive Voice)", "start": 168, "end": 176},
    {"id": "ch15", "num": 15, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 15 — Conditionals & the Unreal", "titleAr": "الفصل 15: الجمل الشرطية (If) والتمني (Wish)", "start": 177, "end": 190},
    {"id": "ch16", "num": 16, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 16 — Reported Speech", "titleAr": "الفصل 16: الكلام المنقول (Reported Speech)", "start": 191, "end": 201},
    {"id": "ch17", "num": 17, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 17 — Gerunds & Infinitives", "titleAr": "الفصل 17: المصدر والـ -ing (Gerunds & Infinitives)", "start": 202, "end": 213},
    {"id": "ch18", "num": 18, "part": "Part III — نظام الأفعال", "titleEn": "Chapter 18 — Phrasal Verbs", "titleAr": "الفصل 18: الأفعال المركبة (Phrasal Verbs)", "start": 214, "end": 227},
    {"id": "ch19", "num": 19, "part": "Part IV — الوصف والربط", "titleEn": "Chapter 19 — Adjectives & Adverbs", "titleAr": "الفصل 19: الصفات والظروف (Adjectives & Adverbs)", "start": 229, "end": 241},
    {"id": "ch20", "num": 20, "part": "Part IV — الوصف والربط", "titleEn": "Chapter 20 — Comparatives & Superlatives", "titleAr": "الفصل 20: المقارنة والتفضيل", "start": 242, "end": 252},
    {"id": "ch21", "num": 21, "part": "Part IV — الوصف والربط", "titleEn": "Chapter 21 — Prepositions", "titleAr": "الفصل 21: حروف الجر (Prepositions)", "start": 253, "end": 266},
    {"id": "ch22", "num": 22, "part": "Part IV — الوصف والربط", "titleEn": "Chapter 22 — Conjunctions & Linking Words", "titleAr": "الفصل 22: أدوات الربط والوصل", "start": 267, "end": 279},
    {"id": "ch23", "num": 23, "part": "Part IV — الوصف والربط", "titleEn": "Chapter 23 — Relative Clauses", "titleAr": "الفصل 23: جمل الوصل (who, which, that)", "start": 280, "end": 290},
    {"id": "ch24", "num": 24, "part": "Part V — الجمل والأسلوب والمراجع", "titleEn": "Chapter 24 — Questions, Negatives & Question Tags", "titleAr": "الفصل 24: الأسئلة والنفي والأسئلة المذيلة", "start": 292, "end": 303},
    {"id": "ch25", "num": 25, "part": "Part V — الجمل والأسلوب والمراجع", "titleEn": "Chapter 25 — Punctuation, Capitalization & Common Mistakes", "titleAr": "الفصل 25: علامات الترقيم والحروف الكبيرة والأخطاء الشائعة", "start": 304, "end": 316},
    {"id": "appA", "num": 26, "part": "Part V — الجمل والأسلوب والمراجع", "titleEn": "Appendix A — Irregular Verbs", "titleAr": "الملحق أ: الأفعال الشاذة كاملة", "start": 317, "end": 329},
    {"id": "appB", "num": 27, "part": "Part V — الجمل والأسلوب والمراجع", "titleEn": "Appendix B — Glossary of Grammar Terms", "titleAr": "الملحق ب: قاموس مصطلحات القواعد", "start": 330, "end": 342},
]


def extract_clean_blocks(doc, start_page, end_page):
    """Extract paragraphs using PyMuPDF blocks so wrapped lines become complete sentences/paragraphs."""
    paragraphs = []
    for pno in range(start_page - 1, end_page):
        blocks = doc[pno].get_text("blocks")
        blocks.sort(key=lambda b: (round(b[1], 1), round(b[0], 1)))
        for idx, b in enumerate(blocks):
            if b[6] != 0:
                continue
            txt = b[4].strip()
            if not txt:
                continue
            if idx == 0 and (txt.startswith("CHAPTER ") or txt.startswith("INTRODUCTION ") or txt.startswith("APPENDIX ")):
                continue
            if txt.isdigit() or txt.startswith("CHAPTER ") or txt.startswith("INTRODUCTION ") or txt.startswith("APPENDIX "):
                continue
            txt = txt.replace("\u2010\n", "").replace("-\n", "-")
            txt = re.sub(r"\s*\n\s*", " ", txt).strip()
            if not txt:
                continue

            # Merge with previous block if previous block ended mid-sentence (no terminal punctuation)
            # and neither is a heading, bullet, or ✓/✗ example
            if paragraphs:
                prev = paragraphs[-1]
                prev_is_heading = len(prev) < 55 and not prev.endswith((".", "!", "?", ":", "…", "”", '"')) and prev[0].isupper() and len(prev.split()) <= 8
                curr_is_special = txt.startswith(("✓", "✗", "•", "1.", "2.", "3.", "4.", "5.", "6.", "7.", "8.", "9."))
                prev_ends_sentence = prev.endswith((".", "!", "?", ":", "…", "”", '"', ")"))
                if not prev_ends_sentence and not prev_is_heading and not curr_is_special and txt[0].islower():
                    paragraphs[-1] = prev + " " + txt
                    continue

            paragraphs.append(txt)
    return paragraphs


def split_sections(paragraphs):
    """Split paragraphs into body, quickReview, practice, answers."""
    idx_qr = next((i for i, p in enumerate(paragraphs) if p.strip() == "Quick Review"), None)
    idx_pr = next((i for i, p in enumerate(paragraphs) if p.strip() == "Practice"), None)
    idx_ans = next((i for i, p in enumerate(paragraphs) if p.strip() == "Answers"), None)

    cuts = sorted([(i, k) for i, k in [(idx_qr, "quickReview"), (idx_pr, "practice"), (idx_ans, "answers")] if i is not None])
    first_cut = cuts[0][0] if cuts else len(paragraphs)
    body_paras = paragraphs[:first_cut]

    out = {"bodyLines": body_paras, "body": "\n".join(body_paras), "quickReview": "", "practice": "", "answers": ""}
    for idx, (pos, key) in enumerate(cuts):
        end = cuts[idx + 1][0] if idx + 1 < len(cuts) else len(paragraphs)
        chunk = paragraphs[pos + 1 : end]
        out[key] = "\n\n".join(chunk).strip()
    return out


def main():
    doc = pymupdf.open(PDF_PATH)
    chapters = []
    total_paras = 0
    for ch in CHAPTER_DEFS:
        paras = extract_clean_blocks(doc, ch["start"], ch["end"])
        parts = split_sections(paras)
        total_paras += len(parts["bodyLines"])
        chapters.append({
            **ch,
            "pageCount": ch["end"] - ch["start"] + 1,
            "bodyLines": parts["bodyLines"],
            "body": parts["body"],
            "quickReview": parts["quickReview"],
            "practice": parts["practice"],
            "answers": parts["answers"],
        })

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(chapters, f, ensure_ascii=False, indent=2)
    print(f"Extracted {len(chapters)} chapters, {total_paras} complete paragraphs to {OUT_PATH}")


if __name__ == "__main__":
    main()
