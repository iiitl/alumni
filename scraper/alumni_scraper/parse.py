"""Turns a raw profile snapshot (from extract.js) into the alumni record the site reads.

LinkedIn shows each list entry as a few lines of text, for example:

    Software Engineer                      <- title
    Google · Full-time                     <- company · employment type
    Jan 2023 - Present · 2 yrs             <- dates · duration
    Bengaluru, Karnataka, India · Hybrid   <- location · workplace type

When someone held several roles at one company, the company is the entry and
each role is a child entry. The parser keys off the date line, which has a
fixed shape, rather than off line positions alone.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Tuple

from alumni_scraper.sources import branch_from_roll, degree_of, normalize_branch, parse_batch

MONTHS = {m: i for i, m in enumerate(
    ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"), start=1)}
_DATE = r"(?:[A-Za-z]{3,9}\.?\s+)?\d{4}"
RANGE_RE = re.compile(rf"^({_DATE})\s*(?:-|–|—|to)\s*(present|{_DATE})\b", re.IGNORECASE)
YEAR_ONLY_RE = re.compile(r"^((?:19|20)\d{2})$")
DURATION_RE = re.compile(r"\b\d+\s+(?:yrs?|mos?|years?|months?)\b", re.IGNORECASE)
EMPLOYMENT_TYPES = {
    "full-time", "part-time", "self-employed", "freelance", "contract", "internship",
    "apprenticeship", "seasonal", "trainee", "permanent", "temporary",
}
WORKPLACE_TYPES = {"on-site", "onsite", "hybrid", "remote"}
IIITL_RE = re.compile(
    r"iiit\s*-?\s*lucknow|indian institute of information technology,?\s*\(?\s*iiit\)?\s*,?\s*lucknow"
    r"|indian institute of information technology,?\s*lucknow|\biiitl\b|\biiit\s*l\b",
    re.IGNORECASE,
)

# "Problem Solving, Teamwork and +7 skills": the skills linked to an entry, not part of it.
SKILL_LINK_RE = re.compile(r"\band \+\d+ skills?$|^skills:", re.IGNORECASE)
# Lines that are badges or toggles rather than data.
NOISE = {"present", "see more", "…see more", "show all", "show more"}
COUNTRIES = {"india", "united states", "united kingdom", "canada", "germany", "singapore", "australia",
             "united arab emirates", "uae", "netherlands", "ireland", "france", "japan", "switzerland"}

MAX_DESCRIPTION = 2000
MAX_ABOUT = 3000


def _clean_lines(lines: List[str]) -> List[str]:
    return [line for line in lines if line.strip().lower() not in NOISE and not SKILL_LINK_RE.search(line.strip())]


def _date(token: str) -> Optional[str]:
    """'Jan 2023' -> '2023-01', '2023' -> '2023'."""
    token = token.strip()
    year = re.search(r"(19|20)\d{2}", token)
    if not year:
        return None
    month = MONTHS.get(token[:3].lower())
    return f"{year.group(0)}-{month:02d}" if month else year.group(0)


def parse_range(line: str) -> Optional[Tuple[Optional[str], Optional[str], bool]]:
    """Reads 'Jan 2023 - Present · 2 yrs' into (start, end, is_current)."""
    head = line.split("·")[0].strip()
    match = RANGE_RE.match(head)
    if not match:
        return None
    start, end = match.group(1), match.group(2)
    current = end.lower() == "present"
    return _date(start), None if current else _date(end), current


def _is_date_line(line: str) -> bool:
    return parse_range(line) is not None


def _split_dot(line: str) -> List[str]:
    return [part.strip() for part in line.split("·") if part.strip()]


def _children_lines(entry: Dict[str, Any]) -> List[str]:
    lines: List[str] = []
    for child in entry.get("children") or []:
        lines.extend(child.get("lines") or [])
        lines.extend(_children_lines(child))
    return lines


def _description(lines: List[str]) -> Optional[str]:
    kept = [line for line in lines if not line.lower().startswith("skills:")]
    text = "\n".join(kept).strip()
    return text[:MAX_DESCRIPTION] or None


def _looks_like_place(text: str) -> bool:
    """'Bengaluru, Karnataka, India', 'Greater Delhi Area' or 'India'; not 'Built the pricing service.'"""
    words = text.split()
    if text.endswith((".", "!", "?", ":")) or len(words) > 8:
        return False
    return "," in text or text.lower().endswith(" area") or len(words) <= 3


def _location_line(line: Optional[str]) -> Tuple[Optional[str], Optional[str]]:
    """'Bengaluru, Karnataka, India · Hybrid' -> ('Bengaluru, Karnataka, India', 'Hybrid').

    A role without a location has its description right after the dates, so a
    line only counts as a location when it reads like one.
    """
    if not line or len(line) > 120 or _is_date_line(line) or DURATION_RE.search(line):
        return None, None
    location, workplace = None, None
    for part in _split_dot(line):
        if part.lower() in WORKPLACE_TYPES:
            workplace = part
        elif part.lower() in EMPLOYMENT_TYPES:
            continue
        elif location is None:
            location = part
    if location is not None and not _looks_like_place(location):
        return (None, workplace) if workplace else (None, None)
    return location, workplace


def _position(lines: List[str], extra: List[str], company: Optional[str]) -> Optional[Dict[str, Any]]:
    """Parses one role. `company` is set when the role sits under a company group."""
    if not lines:
        return None
    date_at = next((i for i, line in enumerate(lines) if _is_date_line(line)), None)
    title = lines[0] if date_at != 0 else None
    employment_type = None

    second = lines[1] if len(lines) > 1 and date_at != 1 else None
    if second:
        parts = _split_dot(second)
        if company is None:
            company = parts[0] if parts and parts[0].lower() not in EMPLOYMENT_TYPES else None
        employment_type = next((p for p in parts if p.lower() in EMPLOYMENT_TYPES), None)

    start = end = None
    current = False
    location = workplace = None
    rest_from = 2 if second else 1
    if date_at is not None:
        start, end, current = parse_range(lines[date_at])
        rest_from = date_at + 1
        if rest_from < len(lines):
            location, workplace = _location_line(lines[rest_from])
            if location or workplace:
                rest_from += 1

    return {
        "title": title,
        "company": company,
        "employmentType": employment_type,
        "startDate": start,
        "endDate": end,
        "current": current,
        "location": location,
        "workplaceType": workplace,
        "description": _description(lines[rest_from:] + extra),
    }


def capture_problem(raw: Dict[str, Any]) -> Optional[str]:
    """Why a captured page can't be used, or None if it can."""
    if not (raw.get("topCard") or {}).get("name"):
        return "Could not read the name from the page"
    sections = raw.get("sections") or {}
    if not any((sections.get(name) or {}).get("found") for name in ("experience", "education")):
        # Every alumnus has at least an education entry. When neither card loads,
        # LinkedIn served a cut-down page (it does this to IPs it is throttling).
        return "Experience and education did not load (LinkedIn may be limiting this IP)"
    return None


def parse_experience(entries: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    positions: List[Dict[str, Any]] = []
    for entry in entries:
        lines = _clean_lines(entry.get("lines") or [])
        children = entry.get("children") or []
        roles = [c for c in children if any(_is_date_line(line) for line in c.get("lines") or [])]

        if roles and not any(_is_date_line(line) for line in lines):
            # Several roles at one company: the entry is the company.
            company = lines[0] if lines else None
            group_location = group_workplace = None
            for line in lines[1:]:
                location, workplace = _location_line(line)
                if location and location.lower() not in EMPLOYMENT_TYPES:
                    group_location, group_workplace = location, workplace
                    break
            for role in roles:
                parsed = _position(_clean_lines(role.get("lines") or []), _clean_lines(_children_lines(role)), company)
                if parsed:
                    parsed["location"] = parsed["location"] or group_location
                    parsed["workplaceType"] = parsed["workplaceType"] or group_workplace
                    positions.append(parsed)
        else:
            parsed = _position(lines, _clean_lines(_children_lines(entry)), None)
            if parsed:
                positions.append(parsed)
    return positions


def parse_education(entries: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    schools = []
    for entry in entries:
        lines = _clean_lines(entry.get("lines") or [])
        if not lines:
            continue
        school = lines[0]
        degree = field = grade = None
        start_year = end_year = None

        for line in lines[1:]:
            dates = parse_range(line)
            if dates:
                start_year = _year(dates[0])
                end_year = _year(dates[1]) if not dates[2] else None
            elif YEAR_ONLY_RE.match(line.split("·")[0].strip()):
                end_year = int(line.split("·")[0].strip())
            elif line.lower().startswith("grade:"):
                grade = line.split(":", 1)[1].strip() or None
            elif degree is None and field is None and not line.lower().startswith(("activities", "skills:")):
                head, _, tail = line.partition(",")
                degree = head.strip() or None
                field = tail.strip() or None

        schools.append({
            "school": school,
            "degree": degree,
            "fieldOfStudy": field,
            "startYear": start_year,
            "endYear": end_year,
            "grade": grade,
            "isIiitl": bool(IIITL_RE.search(school)),
        })
    return schools


def _year(value: Optional[str]) -> Optional[int]:
    return int(value[:4]) if value else None


def parse_skills(entries: List[Dict[str, Any]]) -> List[str]:
    skills: List[str] = []
    for entry in entries:
        lines = entry.get("lines") or []
        if lines and lines[0] not in skills and len(lines[0]) <= 80:
            skills.append(lines[0])
    return skills


def city_from_location(location: Optional[str]) -> Optional[str]:
    """'Greater Bengaluru Area' / 'Bengaluru, Karnataka, India' -> 'Bengaluru'."""
    if not location or location.strip().lower() in COUNTRIES:
        return None
    city = location.split(",")[0].strip()
    city = re.sub(r"^Greater\s+", "", city)
    city = re.sub(r"\s+(Metropolitan\s+(Area|Region)|Area|Region)$", "", city)
    return city or None


def _top_card(raw: Dict[str, Any]) -> Tuple[Optional[str], Optional[str], Optional[str]]:
    """Name, headline and location, with a fallback on the top card's text lines."""
    top = raw.get("topCard") or {}
    name = top.get("name")
    headline = top.get("headline")
    location = top.get("location")
    lines: List[str] = top.get("lines") or []

    if name and lines and (not headline or not location):
        try:
            after_name = lines[lines.index(name) + 1:]
        except ValueError:
            after_name = lines
        if not location:
            for i, line in enumerate(after_name):
                if "contact info" in line.lower():
                    before = line.split("·")[0].strip()
                    if before and before.lower() != "contact info":
                        location = before
                    else:
                        previous = [p for p in after_name[:i] if p.strip() not in ("", "·")]
                        location = previous[-1] if previous else None
                    break
        if not headline:
            # Skip pronouns and connection-degree badges that sit next to the name.
            for line in after_name:
                low = line.lower()
                if re.fullmatch(r"(he|she|they)/\w+", low) or low.startswith("·") or re.fullmatch(r"\d(st|nd|rd|th)", low):
                    continue
                if "contact info" in low or line == location:
                    break
                headline = line
                break
    return name, headline, location


def parse_profile(raw: Dict[str, Any], sources: Optional[List[Dict[str, Any]]] = None) -> Dict[str, Any]:
    """Builds the `alumni` document fields from a snapshot and the spreadsheet rows."""
    sources = sources or []
    sections = raw.get("sections") or {}
    name, headline, location = _top_card(raw)

    experience = parse_experience((sections.get("experience") or {}).get("entries") or [])
    education = parse_education((sections.get("education") or {}).get("entries") or [])
    skills = parse_skills((sections.get("skills") or {}).get("entries") or [])

    current = next((p for p in experience if p["current"]), experience[0] if experience else None)
    iiitl = next((e for e in education if e["isIiitl"]), None)

    def from_sources(key: str) -> Optional[str]:
        return next((str(s[key]) for s in sources if s.get(key)), None)

    batch = parse_batch(from_sources("batch"))
    if batch is None and iiitl:
        batch = iiitl["endYear"]

    program = from_sources("program")
    roll = from_sources("rollNo")
    degree = degree_of(program, roll) or (degree_of(iiitl["degree"]) if iiitl else None)

    # Branch codes (CSE, IT, ...) are B.Tech branches; other programmes are described by `program`.
    branch = normalize_branch(from_sources("branch"))
    if branch is None and degree in ("B.Tech", None):
        branch = normalize_branch(program, strict=True) or branch_from_roll(roll)
        if branch is None and iiitl:
            branch = (normalize_branch(iiitl["fieldOfStudy"], strict=True)
                      or normalize_branch(iiitl["degree"], strict=True))

    # LinkedIn is usually more current; what alumni wrote in the form fills the gaps.
    location = location or from_sources("location")
    city = (city_from_location(location)
            or city_from_location(current["location"] if current else None)
            or city_from_location(from_sources("location")))
    about = raw.get("about")
    return {
        "name": name or from_sources("name"),
        "headline": headline,
        "about": about[:MAX_ABOUT] if about else None,
        "location": location,
        "city": city,
        "role": (current["title"] if current else None) or from_sources("jobTitle"),
        "company": (current["company"] if current else None) or from_sources("company"),
        "batch": batch,
        "degree": degree,
        "program": program,
        "branch": branch,
        "experience": experience,
        "education": education,
        "skills": skills,
        "iiitlEducationFound": iiitl is not None,
    }
