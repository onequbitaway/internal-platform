#!/usr/bin/env python3
"""Write the module the STEDictionary style reads from a word list.

    $ python3 styles/STEDictionary/dictionary.py words.txt \\
        > styles/config/scripts/ste_words.tengo

import.py, beside this file, writes the list from your own copy of
ASD-STE100. You can also write one by hand, or add your company's words
to the one it writes.

A line of the list is a word and its approved parts of speech, divided by
a tab or by spaces:

    cover    n
    clean    adj,v
    utilize  -    use

The parts of speech are n, v, adj, adv, pron, prep, conj and art. Give
each approved form of a word its own line ("remove", "removes",
"removed"): a form that is not listed is not approved. A "-" marks a word
that is not approved, and what follows is what to use in its place: one
alternative or several, divided by commas.
A line that starts with "#" is a comment.
"""
import json
import sys

# "any" is a word that is approved as part of a phrase, such as the
# "sure" of "make sure", and is not held to one part of speech.
PARTS = {"n", "v", "adj", "adv", "pron", "prep", "conj", "art", "any"}


def read(lines):
    approved, instead = {}, {}
    for n, line in enumerate(lines, 1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        fields = line.split(None, 2)
        if len(fields) < 2:
            sys.exit(f"line {n}: '{line}' has no part of speech")
        word, parts = fields[0].lower(), fields[1]
        if parts == "-":
            if len(fields) < 3:
                sys.exit(f"line {n}: '{word}' has no word to use in its place")
            instead[word] = fields[2]
            continue
        given = parts.lower().split(",")
        bad = [p for p in given if p not in PARTS]
        if bad:
            sys.exit(f"line {n}: '{bad[0]}' is not a part of speech")
        have = approved.get(word, "").split(",") if word in approved else []
        approved[word] = ",".join(sorted(set(have + given)))
    return approved, instead


# A table is written a few hundred entries at a time: Vale reads a script
# on a stack that one large table does not fit on.
CHUNK = 400


def table(name, entries):
    rows = [f"  {json.dumps(k)}: {json.dumps(v)}" for k, v in sorted(entries.items())]
    print(f"{name} := {{}}")
    for i in range(0, len(rows), CHUNK):
        print("for k, v in {")
        print(",\n".join(rows[i:i + CHUNK]))
        print(f"}} {{ {name}[k] = v }}")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    with open(sys.argv[1], encoding="utf-8") as f:
        approved, instead = read(f)
    print("// Written by dictionary.py. Change the word list, not this file.")
    table("approved", approved)
    table("instead", instead)
    print("export {approved: approved, instead: instead}")


if __name__ == "__main__":
    main()
