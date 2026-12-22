#!/usr/bin/env python3
"""Write a word list from your own copy of ASD-STE100.

    $ pip install pdfplumber
    $ python3 styles/STEDictionary/import.py ASD-STE100_ISSUE9.pdf > words.txt
    $ python3 styles/STEDictionary/dictionary.py words.txt \\
        > styles/config/scripts/ste_words.tengo

The specification is free to download from https://www.asd-ste100.org.
This reads part 2 of it, the dictionary, and writes each approved word
with its part of speech and each word that is not approved with its
alternatives, in the format dictionary.py reads. Meanings and
examples are not read.

The list this writes is taken from the specification, which is ASD's
property: its copyright notice permits no reproduction or publication, in
whole or in part, without ASD's written authority. Keep the list and the
module made from it for your own use, and out of any public repository,
unless that notice gives your organization the right to do more.

Written against Issue 9 (2025-01-15). The entry counts it prints are
there to compare with the counts the dictionary's introduction gives.
"""
import collections
import re
import sys

PARTS = {"n", "v", "adj", "adv", "pron", "prep", "conj", "art"}
TAGS = PARTS | {"prefix"}
PART = re.compile(r"\((\w+)\)[,.]?$")
PAGE = re.compile(r"Page\s+2-1-[A-Z]\d+|2-1-[A-Z]\d+\s+Part")

# Lines of one entry are this far apart at the most; the next entry
# starts lower.
LEADING = 13.5


class Entry:
    def __init__(self):
        self.head = []   # the lines of column 1, as text
        self.alts = []
        self.last = 0.0  # where its last line of column 1 is

    def parse(self):
        """The entry's words, its part of speech, and its other forms."""
        text = " ".join(self.head)
        tags = [(m.start(), m.end(), m.group(1)) for m in re.finditer(r"\((\w+)\)", text)
                if m.group(1) in TAGS]
        if not tags:
            return None
        start, end, part = tags[-1]
        # "so (that)" is a phrase: keep its words, so that it is not read
        # as an entry for "so".
        name = re.sub(r"[()]", " ", text[:start]).split()
        forms = []
        for form in re.sub(r"[()]|\balso\b", " ", text[end:]).split(","):
            forms.extend(form.split())
        return name, part, forms


def lines(words):
    """Words grouped into lines, top to bottom."""
    rows = collections.defaultdict(list)
    for w in words:
        rows[round(w["top"] / 3)].append(w)
    return [sorted(rows[k], key=lambda w: w["x0"]) for k in sorted(rows)]


def read(path):
    try:
        import pdfplumber
    except ImportError:
        sys.exit("this needs pdfplumber: pip install pdfplumber")

    entries = []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ""
            if not PAGE.search(text):
                continue
            body = [w for w in page.extract_words(extra_attrs=["fontname"])
                    if 85 < w["top"] < 715]
            bold = [w for w in body if "Bold" in w["fontname"]]
            if not bold:
                continue
            # The columns move with the binding margin of the page.
            left = min(w["x0"] for w in bold)
            first = [w for w in bold if w["x0"] < left + 100]
            second = [w for w in body if left + 100 <= w["x0"] < left + 232
                      and "Bold" not in w["fontname"]]

            marks = []  # (top, kind, tokens)
            for row in lines(first):
                marks.append((row[0]["top"] - 2, "head", [w["text"] for w in row]))
            for row in lines(second):
                marks.append((row[0]["top"], "alt", [w["text"] for w in row]))
            fresh = True  # nothing of column 1 read on this page yet
            for top, kind, tokens in sorted(marks, key=lambda m: (m[0], m[1] == "alt")):
                if kind == "alt":
                    if entries:
                        alternative(entries[-1], tokens)
                    continue
                line = " ".join(tokens)
                last = entries[-1] if entries else None
                wrapped = last is not None and last.parse() is None
                near = last is not None and not fresh and top - last.last <= LEADING
                if last is None or not (wrapped or near):
                    entries.append(Entry())
                entries[-1].head.append(line)
                entries[-1].last = top
                fresh = False
    return entries


def alternative(entry, tokens):
    """An alternative is a line in capitals: "MAKE SURE (v)"."""
    words = [t for t in tokens if not re.match(r"^\(\w+\)[,.]?$", t)]
    # A line in parentheses says how to use the one above it.
    if any(re.search(r"[()\[\]…]", w) for w in words):
        return
    if not words or any(w != w.upper() or not re.search("[A-Z]", w) for w in words):
        return
    entry.alts.append(" ".join(words).lower().strip(",.;:"))


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    approved = collections.defaultdict(set)
    instead = collections.OrderedDict()
    counts = collections.Counter()
    for entry in read(sys.argv[1]):
        parsed = entry.parse()
        if parsed is None or not all(re.match(r"^[A-Za-z][A-Za-z'-]*$", w) for w in parsed[0] + parsed[2]):
            continue
        if not parsed[0]:
            continue
        words, part, forms = parsed
        alts = entry.alts
        name = " ".join(words)
        if name == name.upper() and re.search("[A-Z]", name):
            counts["approved"] += 1
            # Each word of "MAKE SURE" is approved; the pair has the part
            # of speech, and the words alone are not held to one.
            given = part if part in PARTS and len(words) == 1 else "any"
            for w in words + forms:
                approved[w.lower()].add(given)
        else:
            counts["not approved"] += 1
            if len(words) == 1 and alts:
                instead.setdefault(name.lower(), [])
                for a in alts:
                    if a not in instead[name.lower()]:
                        instead[name.lower()].append(a)

    print("# Written by import.py from your copy of ASD-STE100.")
    print("# For your own use: see the copyright notice of the specification.")
    for w in sorted(approved):
        print(f"{w}\t{','.join(sorted(approved[w]))}")
    for w, alts in instead.items():
        if w not in approved:
            print(f"{w}\t-\t{', '.join(alts)}")
    print(f"{counts['approved']} approved entries, {counts['not approved']} not approved",
          file=sys.stderr)


if __name__ == "__main__":
    main()
