"""Reads alumni spreadsheets (.xlsx, .xls, .csv) and pulls out LinkedIn profile URLs.

Column names vary between files, so known columns are matched by header name
and the LinkedIn URL is found by looking at every cell in the row (and at cell
hyperlinks, for sheets where the cell only says "LinkedIn").
"""

from __future__ import annotations

import csv
import datetime as dt
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, Iterable, Iterator, List, Optional, Tuple
from urllib.parse import quote, unquote

PROFILE_RE = re.compile(
    r"(?:https?://)?(?:[a-z0-9-]+\.)?linkedin\.com/(?:mwlite/)?in/([^/?#\s\"'<>]+)",
    re.IGNORECASE,
)
ANY_LINKEDIN_RE = re.compile(r"linkedin\.com|lnkd\.in", re.IGNORECASE)

# Header aliases, compared after `_normalize_header`.
FIELD_ALIASES: Dict[str, Tuple[str, ...]] = {
    "linkedin": ("linkedin", "linkedin url", "linkedin profile", "linkedin id", "linkedin link",
                 "linkedin profile url", "linkedin profile link", "profile url", "profile link"),
    "name": ("name", "full name", "student name", "alumni name", "alumnus name", "name of student",
             "name of the student", "candidate name"),
    "batch": ("batch", "passing year", "year of passing", "graduation year", "graduating year",
              "passout year", "pass out year", "passout batch", "batch year", "year of graduation"),
    "entryYear": ("year of entry", "entry year", "admission year", "year of admission", "joining year"),
    "program": ("program", "programme", "program name", "programme name", "course", "course name",
                "degree", "degree program", "degree programme"),
    "branch": ("branch", "department", "dept", "stream", "discipline", "specialization", "specialisation"),
    "company": ("company", "current company", "employer", "current employer", "organization", "organisation",
                "current organization", "current organisation"),
    "jobTitle": ("job title", "designation", "title", "role", "current role", "position", "current position"),
    "location": ("location", "city", "current location", "current city"),
    "rollNo": ("roll no", "roll number", "roll", "enrollment no", "enrolment no", "enrollment number",
               "enrolment number", "enrollment", "enrolment", "registration no", "reg no"),
    "email": ("email", "email id", "e mail", "mail", "mail id", "email address", "personal email",
              "institute email", "college email"),
}

SPREADSHEET_SUFFIXES = (".xlsx", ".xlsm", ".xls", ".csv")


@dataclass
class SourceRow:
    """One spreadsheet row that holds a usable LinkedIn profile URL."""

    file: str
    sheet: str
    row: int
    slug: str
    fields: Dict[str, str] = field(default_factory=dict)

    def as_source(self) -> Dict[str, object]:
        return {"file": self.file, "sheet": self.sheet, "row": self.row, **self.fields}


@dataclass
class SheetReport:
    """What was found in one sheet, for `inspect` and `import` summaries."""

    file: str
    sheet: str
    header_row: Optional[int] = None
    columns: Dict[str, str] = field(default_factory=dict)
    data_rows: int = 0
    rows: List[SourceRow] = field(default_factory=list)
    unsupported: List[Tuple[int, str]] = field(default_factory=list)
    without_linkedin: int = 0
    # Rows whose consent column is not "Yes": never queued, and removed if queued earlier.
    no_consent: List[Tuple[int, Optional[str]]] = field(default_factory=list)


def profile_slug(value: object) -> Optional[str]:
    """Returns the profile slug of a LinkedIn /in/ URL inside `value`, or None."""
    if value is None:
        return None
    match = PROFILE_RE.search(str(value))
    if not match:
        return None
    slug = unquote(match.group(1)).strip().strip(".,;").lower()
    return slug or None


def profile_url(slug: str, base_url: str = "https://www.linkedin.com") -> str:
    return f"{base_url}/in/{quote(slug, safe='-_.~')}/"


def parse_batch(value: object) -> Optional[int]:
    """Reads a graduation year from values like 2023, '2023', '2019-2023' or '2019-23'."""
    if value is None:
        return None
    text = str(value)
    span = re.search(r"((?:19|20)\d{2})\s*[-–/]\s*(\d{2,4})", text)
    if span:
        end = span.group(2)
        return int(end) if len(end) == 4 else int(span.group(1)[:2] + end)
    years = re.findall(r"(?:19|20)\d{2}", text)
    return int(years[-1]) if years else None


_BRANCH_PATTERNS = (
    ("CSAI", re.compile(r"\bcs\s*-?\s*ai\b|artificial intelligence|\bcsai\b|\bai\s*&?\s*ml\b", re.I)),
    ("CSB", re.compile(r"\bcsb\b|\bcs\s*-?\s*b\b|business", re.I)),
    ("IT", re.compile(r"\bit\b|information technology", re.I)),
    ("ECE", re.compile(r"\bece\b|electronics", re.I)),
    ("CSE", re.compile(r"\bcse\b|\bcs\b|computer science|computer engineering", re.I)),
)
# B.Tech roll-number prefixes seen in IIITL roll numbers (e.g. LCS2023021).
_ROLL_PREFIX_BRANCH = {"LCS": "CSE", "LIT": "IT", "LCI": "CSAI", "LCB": "CSB"}

_DEGREES = (
    ("B.Tech", re.compile(r"\bb\.?\s*tech\b|bachelor of technology", re.I)),
    ("M.Tech", re.compile(r"\bm\.?\s*tech\b|master of technology", re.I)),
    ("MBA", re.compile(r"\bmba\b|master of business administration", re.I)),
    ("M.Sc.", re.compile(r"\bm\.?\s*sc\b|master of science", re.I)),
    ("PhD", re.compile(r"\bph\.?\s*d\b|doctor of philosophy", re.I)),
)


def degree_of(program: object = None, roll: object = None) -> Optional[str]:
    """'B. Tech (IT)' -> 'B.Tech', 'MBA (Digital Business)' -> 'MBA'; falls back on B.Tech roll prefixes."""
    if program:
        for name, pattern in _DEGREES:
            if pattern.search(str(program)):
                return name
    if roll and str(roll).strip().upper()[:3] in _ROLL_PREFIX_BRANCH:
        return "B.Tech"
    return None


def normalize_branch(value: object, strict: bool = False) -> Optional[str]:
    """Maps free-text branch names to the codes the directory filters on (CSE, IT, CSAI, CSB, ECE).

    Unknown values are kept as written, unless `strict`, which returns None for them
    (used for text guessed from LinkedIn rather than typed into a spreadsheet).
    """
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    for code, pattern in _BRANCH_PATTERNS:
        if pattern.search(text):
            return code
    return None if strict else text


def branch_from_roll(roll: object) -> Optional[str]:
    if not roll:
        return None
    return _ROLL_PREFIX_BRANCH.get(str(roll).strip().upper()[:3])


def _normalize_header(value: object) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").lower()).strip()


def _match_field(header: str) -> Optional[str]:
    if not header:
        return None
    for name, aliases in FIELD_ALIASES.items():
        if header in aliases:
            return name
    # Consent first: "Consent to share your LinkedIn profile" is a consent
    # question, not the profile URL.
    if "consent" in header:
        return "consent"
    if "linkedin" in header:
        return "linkedin"
    if "mail" in header:
        return "email"
    if "roll" in header or "enrol" in header:
        return "rollNo"
    if "branch" in header or "department" in header:
        return "branch"
    if "batch" in header or "passing" in header or "graduat" in header:
        return "batch"
    if "year of entry" in header or "admission" in header:
        return "entryYear"
    if "program" in header or "course" in header or "degree" in header:
        return "program"
    if "location" in header:
        return "location"
    if "employer" in header or "organi" in header or "company" in header:
        return "company"
    if "designation" in header or "job title" in header:
        return "jobTitle"
    if header.endswith("name") and not any(w in header for w in ("company", "father", "mother", "org", "user")):
        return "name"
    return None


def _cell_text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    if isinstance(value, (dt.datetime, dt.date)):
        return str(value.year)
    return str(value).strip()


Cell = Tuple[object, Optional[str]]  # (value, hyperlink target)


def _rows_xlsx(path: Path) -> Iterator[Tuple[str, Iterator[List[Cell]]]]:
    from openpyxl import load_workbook

    # read_only mode drops hyperlinks, which some sheets use for the LinkedIn column.
    workbook = load_workbook(path, data_only=True)
    for sheet in workbook.worksheets:
        def rows(sheet=sheet):
            for row in sheet.iter_rows():
                yield [(c.value, c.hyperlink.target if c.hyperlink else None) for c in row]
        yield sheet.title, rows()


def _rows_xls(path: Path) -> Iterator[Tuple[str, Iterator[List[Cell]]]]:
    import xlrd

    book = xlrd.open_workbook(str(path))
    for sheet in book.sheets():
        links = getattr(sheet, "hyperlink_map", {}) or {}

        def rows(sheet=sheet, links=links):
            for r in range(sheet.nrows):
                yield [
                    (sheet.cell_value(r, c), getattr(links.get((r, c)), "url_or_path", None))
                    for c in range(sheet.ncols)
                ]
        yield sheet.name, rows()


def _rows_csv(path: Path) -> Iterator[Tuple[str, Iterator[List[Cell]]]]:
    def rows():
        with path.open(newline="", encoding="utf-8-sig") as handle:
            for row in csv.reader(handle):
                yield [(value, None) for value in row]
    yield "csv", rows()


def _sheets(path: Path):
    suffix = path.suffix.lower()
    if suffix in (".xlsx", ".xlsm"):
        return _rows_xlsx(path)
    if suffix == ".xls":
        return _rows_xls(path)
    if suffix == ".csv":
        return _rows_csv(path)
    raise ValueError(f"Unsupported file type: {path.name} (use .xlsx, .xls or .csv)")


def expand_paths(paths: Iterable[str]) -> List[Path]:
    """Expands folders into the spreadsheets inside them, skipping Excel lock files."""
    found: List[Path] = []
    for raw in paths:
        path = Path(raw).expanduser()
        if path.is_dir():
            found.extend(
                sorted(p for p in path.rglob("*")
                       if p.suffix.lower() in SPREADSHEET_SUFFIXES and not p.name.startswith("~$"))
            )
        elif path.exists():
            found.append(path)
        else:
            raise FileNotFoundError(f"No such file or folder: {raw}")
    return found


def read_file(path: Path) -> List[SheetReport]:
    reports = []
    for sheet_name, rows in _sheets(path):
        reports.append(_read_sheet(path.name, sheet_name, rows))
    return reports


def _read_sheet(file_name: str, sheet_name: str, rows: Iterator[List[Cell]]) -> SheetReport:
    report = SheetReport(file=file_name, sheet=sheet_name)
    columns: Dict[int, str] = {}

    for index, cells in enumerate(rows, start=1):
        texts = [_cell_text(value) for value, _ in cells]
        if not any(texts):
            continue

        # The header is the first row (within the first ten) naming a known column.
        if report.header_row is None and index <= 10 and not columns:
            matched = {i: _match_field(_normalize_header(t)) for i, t in enumerate(texts)}
            matched = {i: f for i, f in matched.items() if f}
            looks_like_data = any("@" in t or "http" in t.lower() or "linkedin.com" in t.lower() for t in texts)
            if matched and not looks_like_data:
                for i, name in matched.items():
                    if name not in columns.values():
                        columns[i] = name
                        report.columns[name] = texts[i]
                report.header_row = index
                continue

        report.data_rows += 1
        fields = {
            name: texts[i]
            for i, name in columns.items()
            if name not in ("linkedin", "consent") and i < len(texts) and texts[i]
        }

        slug, unsupported = _find_profile(cells, texts, columns)
        consent_at = next((i for i, name in columns.items() if name == "consent"), None)
        if consent_at is not None:
            answer = texts[consent_at].lower() if consent_at < len(texts) else ""
            if not answer.startswith("y"):
                report.no_consent.append((index, slug))
                continue

        if slug:
            report.rows.append(SourceRow(file_name, sheet_name, index, slug, fields))
        elif unsupported:
            report.unsupported.append((index, unsupported))
        else:
            report.without_linkedin += 1
    return report


def _find_profile(cells: List[Cell], texts: List[str], columns: Dict[int, str]):
    """Finds a profile slug in the row, preferring the LinkedIn column."""
    order = [i for i, name in columns.items() if name == "linkedin"]
    order += [i for i in range(len(cells)) if i not in order]
    unsupported = None
    for i in order:
        value, link = cells[i]
        for candidate in (link, texts[i]):
            slug = profile_slug(candidate)
            if slug:
                return slug, None
            if candidate and unsupported is None and ANY_LINKEDIN_RE.search(str(candidate)):
                unsupported = str(candidate)
    return None, unsupported
