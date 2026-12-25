"""Build the offline English dictionary and thesaurus from the pinned public archive."""
import gzip
import hashlib
import json
from pathlib import Path
import sys
import unicodedata
from zipfile import ZipFile

SOURCE = "https://en-word.net/downloads/english-wordnet-2025-json.zip"
EXPECTED = "7d749f6e2c39e6970e4997839dcf6e42fd281f3c2fae0171d2192bae8cfa4b51"
DEST = Path(__file__).resolve().parents[2] / "src/webappxai/english-2025.gz"


def build(archive):
    if hashlib.sha256(archive.read_bytes()).hexdigest() != EXPECTED:
        raise ValueError(f"Expected the Open English Wordnet 2025 archive from {SOURCE}")
    senses = []
    offsets = {}
    terms = {}
    with ZipFile(archive) as bundle:
        files = sorted(bundle.namelist())
        for name in files:
            if name.startswith(("noun.", "adj.", "verb.", "adv.")) and name.endswith(".json"):
                for key, entry in json.loads(bundle.read(name)).items():
                    offsets[key] = len(senses)
                    senses.append([key, entry["definition"][0], entry["members"]])
        for name in files:
            if name.startswith("entries-") and name.endswith(".json"):
                for term, parts in json.loads(bundle.read(name)).items():
                    key = unicodedata.normalize("NFKC", term).lower().replace("’", "'")
                    values = terms.setdefault(key, [])
                    for part in parts.values():
                        for sense in part["sense"]:
                            index = offsets[sense["synset"]]
                            if index not in values:
                                values.append(index)
    payload = {
        "attribution": "Open English Wordnet Community, Open English Wordnet 2025, derived from Princeton WordNet. Adapted for WebAppX with normalized keys, definitions and synonym groups. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/",
        "source": SOURCE, "sourceSha256": EXPECTED, "senses": senses, "terms": terms,
    }
    data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode()
    with DEST.open("wb") as out:
        with gzip.GzipFile(filename="", fileobj=out, mode="wb", mtime=0, compresslevel=9) as stream:
            stream.write(data)
    print(f"{len(terms)} normalized terms, {len(senses)} senses, {DEST.stat().st_size} bytes")


if __name__ == "__main__":
    build(Path(sys.argv[1]))
