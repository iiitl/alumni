import csv

import pytest
from openpyxl import Workbook

from alumni_scraper.sources import (
    branch_from_roll,
    expand_paths,
    normalize_branch,
    parse_batch,
    profile_slug,
    profile_url,
    read_file,
)


@pytest.mark.parametrize("value, slug", [
    ("https://www.linkedin.com/in/aarav-mehta/", "aarav-mehta"),
    ("linkedin.com/in/Aarav-Mehta", "aarav-mehta"),
    ("https://in.linkedin.com/in/aarav-mehta?originalSubdomain=in", "aarav-mehta"),
    ("http://www.linkedin.com/in/aarav-mehta/en", "aarav-mehta"),
    ("https://www.linkedin.com/mwlite/in/aarav-mehta", "aarav-mehta"),
    ("see www.linkedin.com/in/aarav-mehta-1a2b3c4d.", "aarav-mehta-1a2b3c4d"),
    ("https://www.linkedin.com/in/%C3%A9lodie-roy/", "élodie-roy"),
    ("https://www.linkedin.com/company/google/", None),
    ("https://lnkd.in/abc123", None),
    ("", None),
    (None, None),
])
def test_profile_slug(value, slug):
    assert profile_slug(value) == slug


def test_profile_url_round_trips_unicode():
    assert profile_url("élodie-roy") == "https://www.linkedin.com/in/%C3%A9lodie-roy/"


@pytest.mark.parametrize("value, year", [
    (2021, 2021), ("2021", 2021), (2021.0, 2021), ("2017-2021", 2021), ("2017 - 21", 2021),
    ("Batch of 2019", 2019), ("N/A", None), (None, None),
])
def test_parse_batch(value, year):
    assert parse_batch(value) == year


@pytest.mark.parametrize("value, code", [
    ("CSE", "CSE"), ("Computer Science", "CSE"), ("Information Technology", "IT"), ("it", "IT"),
    ("CS-AI", "CSAI"), ("Computer Science and Artificial Intelligence", "CSAI"),
    ("Computer Science and Business", "CSB"), ("ECE", "ECE"), ("Mechanical", "Mechanical"),
])
def test_normalize_branch(value, code):
    assert normalize_branch(value) == code


def test_normalize_branch_strict_drops_unknown():
    assert normalize_branch("Bachelor of Technology - BTech", strict=True) is None


def test_branch_from_roll():
    assert branch_from_roll("LIT2023002") == "IT"
    assert branch_from_roll("lcs2023021") == "CSE"
    assert branch_from_roll("XYZ1") is None


def test_reads_xlsx_with_title_row_aliases_and_hyperlinks(tmp_path):
    wb = Workbook()
    ws = wb.active
    ws.title = "Batch 2021"
    ws.append(["IIITL alumni list 2021"])
    ws.append(["Sr No", "Student Name", "Roll No.", "Passing Year", "Dept", "Email ID", "LinkedIn Profile"])
    ws.append([1, "Aarav Mehta", "LIT2017001", 2021, "IT", "aarav@example.com",
               "https://www.linkedin.com/in/aarav-mehta/"])
    ws.append([2, "Ishita Verma", "LCS2017002", 2021, "CSE", "", "LinkedIn"])
    ws["G4"].hyperlink = "https://in.linkedin.com/in/ishita-verma"
    ws.append([3, "No Link", "LCS2017003", 2021, "CSE", "", ""])
    ws.append([4, "Short Link", "LCS2017004", 2021, "CSE", "", "https://lnkd.in/xyz"])
    path = tmp_path / "alumni.xlsx"
    wb.save(path)

    [report] = read_file(path)
    assert report.header_row == 2
    assert report.columns == {
        "name": "Student Name", "rollNo": "Roll No.", "batch": "Passing Year", "branch": "Dept",
        "email": "Email ID", "linkedin": "LinkedIn Profile",
    }
    assert [r.slug for r in report.rows] == ["aarav-mehta", "ishita-verma"]
    assert report.rows[0].fields == {
        "name": "Aarav Mehta", "rollNo": "LIT2017001", "batch": "2021", "branch": "IT", "email": "aarav@example.com",
    }
    assert report.rows[0].row == 3 and report.rows[0].sheet == "Batch 2021"
    assert report.without_linkedin == 2  # the title row and "No Link"
    assert report.unsupported == [(6, "https://lnkd.in/xyz")]


def test_finds_url_in_any_column_without_header(tmp_path):
    path = tmp_path / "plain.csv"
    with path.open("w", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(["Aarav", "https://linkedin.com/in/aarav-mehta"])
        writer.writerow(["Ishita", "linkedin.com/in/ishita-verma/"])

    [report] = read_file(path)
    assert report.header_row is None
    assert [r.slug for r in report.rows] == ["aarav-mehta", "ishita-verma"]


def test_expand_paths_skips_lock_files_and_other_types(tmp_path):
    (tmp_path / "a.xlsx").write_bytes(b"")
    (tmp_path / "~$a.xlsx").write_bytes(b"")
    (tmp_path / "notes.txt").write_text("x")
    (tmp_path / "sub").mkdir()
    (tmp_path / "sub" / "b.csv").write_text("x")
    assert [p.name for p in expand_paths([str(tmp_path)])] == ["a.xlsx", "b.csv"]


@pytest.mark.parametrize("program, roll, degree", [
    ("B. Tech (IT)", None, "B.Tech"), ("B.Tech (CSAI)", None, "B.Tech"), ("MBA (Digital Business)", None, "MBA"),
    ("MTech Computer Science", None, "M.Tech"), ("M.Sc. (Data Science)", None, "M.Sc."), (None, "LCB2021004", "B.Tech"),
    (None, "MDB2022001", None), (None, None, None),
])
def test_degree_of(program, roll, degree):
    from alumni_scraper.sources import degree_of
    assert degree_of(program, roll) == degree


def test_google_form_sheet_skips_rows_without_consent(tmp_path):
    wb = Workbook()
    ws = wb.active
    ws.title = "Form Responses 1"
    ws.append(["Timestamp", "Name", "Personal Email Address (will not be publicly listed)",
               "Phone Number (will not be publicly listed)", "Roll Number (in case you remember)", "Gender",
               "Year of Entry", "Year of Passing", "Program Name", "Current Employer/Organization",
               "Job Title/Designation", "Location of Employment (City & Country)", "LinkedIn Profile URL",
               "Consent to Share Data with Alumni Network", "Permission to Contact", "Email Address"])
    ws.append(["t", "Test One", "one@example.com", "9999999999", "LIT2019001", "X", 2019, 2023, "B. Tech (IT)",
               "Acme", "Engineer", "Pune, India", "https://www.linkedin.com/in/test-one/", "Yes", "Yes", "o@x.com"])
    ws.append(["t", "Test Two", "two@example.com", "8888888888", "MDB2022002", "X", 2022, 2024,
               "MBA (Digital Business)", "Beta", "Analyst", "Delhi", "https://www.linkedin.com/in/test-two/",
               "No", "No", "t@x.com"])
    path = tmp_path / "form.xlsx"
    wb.save(path)

    [report] = read_file(path)
    assert set(report.columns) == {"name", "email", "rollNo", "entryYear", "batch", "program", "company",
                                   "jobTitle", "location", "linkedin", "consent"}
    assert [r.slug for r in report.rows] == ["test-one"]
    assert report.rows[0].fields == {
        "name": "Test One", "email": "one@example.com", "rollNo": "LIT2019001", "entryYear": "2019",
        "batch": "2023", "program": "B. Tech (IT)", "company": "Acme", "jobTitle": "Engineer", "location": "Pune, India",
    }
    assert report.no_consent == [(3, "test-two")]


def test_consent_question_naming_linkedin_is_still_a_consent_column(tmp_path):
    wb = Workbook()
    ws = wb.active
    ws.append(["Name", "LinkedIn Profile URL", "Consent to share your LinkedIn profile"])
    ws.append(["Test One", "https://www.linkedin.com/in/test-one/", "Yes"])
    ws.append(["Test Two", "https://www.linkedin.com/in/test-two/", "No"])
    path = tmp_path / "form.xlsx"
    wb.save(path)

    [report] = read_file(path)
    assert report.columns["consent"] == "Consent to share your LinkedIn profile"
    assert [r.slug for r in report.rows] == ["test-one"]
    assert report.no_consent == [(3, "test-two")]
