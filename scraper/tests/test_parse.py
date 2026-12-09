from alumni_scraper.parse import (
    capture_problem,
    city_from_location,
    parse_education,
    parse_experience,
    parse_profile,
    parse_range,
    parse_skills,
)


def entry(*lines, children=()):
    return {"lines": list(lines), "children": list(children)}


def test_parse_range():
    assert parse_range("Jan 2023 - Present · 2 yrs 1 mo") == ("2023-01", None, True)
    assert parse_range("Jun 2021 – Aug 2022 · 1 yr 3 mos") == ("2021-06", "2022-08", False)
    assert parse_range("2017 - 2021") == ("2017", "2021", False)
    assert parse_range("Sept 2020 - Dec 2020") == ("2020-09", "2020-12", False)
    assert parse_range("Software Engineer") is None
    assert parse_range("Google · Full-time") is None


def test_single_role():
    [role] = parse_experience([entry(
        "Software Engineer",
        "Flipkart · Full-time",
        "Jul 2021 - Dec 2022 · 1 yr 6 mos",
        "Bengaluru, Karnataka, India · Hybrid",
        children=[entry("Built the pricing service."), entry("Skills: Java · Kafka")],
    )])
    assert role == {
        "title": "Software Engineer",
        "company": "Flipkart",
        "employmentType": "Full-time",
        "startDate": "2021-07",
        "endDate": "2022-12",
        "current": False,
        "location": "Bengaluru, Karnataka, India",
        "workplaceType": "Hybrid",
        "description": "Built the pricing service.",
    }


def test_role_without_company_line_or_location():
    [role] = parse_experience([entry("Freelance Developer", "2019 - 2020")])
    assert role["title"] == "Freelance Developer"
    assert role["company"] is None
    assert (role["startDate"], role["endDate"]) == ("2019", "2020")
    assert role["location"] is None


def test_several_roles_at_one_company():
    roles = parse_experience([entry(
        "Google",
        "Full-time · 3 yrs 2 mos",
        "Bengaluru, Karnataka, India",
        children=[
            entry("Software Engineer II", "Jan 2024 - Present · 1 yr", children=[entry("Search infra.")]),
            entry("Software Engineer", "Full-time", "Oct 2021 - Dec 2023 · 2 yrs 3 mos", "Hyderabad, Telangana, India"),
        ],
    )])
    assert [(r["title"], r["company"], r["current"]) for r in roles] == [
        ("Software Engineer II", "Google", True),
        ("Software Engineer", "Google", False),
    ]
    assert roles[0]["location"] == "Bengaluru, Karnataka, India"  # from the company group
    assert roles[0]["description"] == "Search infra."
    assert roles[1]["location"] == "Hyderabad, Telangana, India"
    assert roles[1]["employmentType"] == "Full-time"


def test_education():
    schools = parse_education([
        entry("Indian Institute of Information Technology, Lucknow",
              "Bachelor of Technology - BTech, Information Technology", "2017 - 2021", "Grade: 8.9"),
        entry("Delhi Public School", "2017"),
        entry("Carnegie Mellon University", "Master of Science - MS, Computer Science", "Aug 2022 - Present"),
    ])
    assert schools[0] == {
        "school": "Indian Institute of Information Technology, Lucknow",
        "degree": "Bachelor of Technology - BTech",
        "fieldOfStudy": "Information Technology",
        "startYear": 2017,
        "endYear": 2021,
        "grade": "8.9",
        "isIiitl": True,
    }
    assert schools[1]["endYear"] == 2017 and not schools[1]["isIiitl"]
    assert schools[2]["startYear"] == 2022 and schools[2]["endYear"] is None


def test_iiitl_name_variants():
    for name in ("IIIT Lucknow", "IIIT-Lucknow", "Indian Institute of Information Technology (IIIT), Lucknow", "IIITL"):
        assert parse_education([entry(name)])[0]["isIiitl"], name
    assert not parse_education([entry("IIIT Allahabad")])[0]["isIiitl"]


def test_skills_and_city():
    assert parse_skills([entry("Go", "Endorsed by 3 colleagues"), entry("Go"), entry("Kubernetes")]) == ["Go", "Kubernetes"]
    assert city_from_location("Greater Bengaluru Area") == "Bengaluru"
    assert city_from_location("San Francisco Bay Area") == "San Francisco Bay"
    assert city_from_location("Lucknow, Uttar Pradesh, India") == "Lucknow"
    assert city_from_location(None) is None


def _raw(**top):
    return {
        "topCard": {"name": "Aarav Mehta", "headline": "SDE II at Google", "location": "Bengaluru, Karnataka, India",
                    "lines": [], **top},
        "about": "I build things.",
        "sections": {
            "experience": {"entries": [
                entry("Software Engineer II", "Google · Full-time", "Jan 2024 - Present · 1 yr"),
                entry("Intern", "Amazon · Internship", "May 2020 - Jul 2020 · 3 mos"),
            ]},
            "education": {"entries": [
                entry("IIIT Lucknow", "Bachelor of Technology - BTech, Information Technology", "2017 - 2021"),
            ]},
            "skills": {"entries": [entry("Go")]},
        },
    }


def test_profile_prefers_spreadsheet_batch_and_branch():
    profile = parse_profile(_raw(), [{"batch": "2016-2020", "branch": "Computer Science"}])
    assert (profile["name"], profile["role"], profile["company"]) == ("Aarav Mehta", "Software Engineer II", "Google")
    assert (profile["batch"], profile["branch"], profile["city"]) == (2020, "CSE", "Bengaluru")
    assert profile["iiitlEducationFound"] is True


def test_profile_falls_back_to_linkedin_education_and_roll_number():
    assert parse_profile(_raw(), [])[("batch")] == 2021
    assert parse_profile(_raw(), [])["branch"] == "IT"
    assert parse_profile(_raw(), [{"rollNo": "LCI2017009"}])["branch"] == "CSAI"


def test_top_card_fallback_from_lines():
    profile = parse_profile(_raw(headline=None, location=None, lines=[
        "Aarav Mehta", "He/Him", "· 3rd", "SDE II at Google | IIITL '21", "Google",
        "Bengaluru, Karnataka, India · Contact info", "500+ connections",
    ]))
    assert profile["headline"] == "SDE II at Google | IIITL '21"
    assert profile["location"] == "Bengaluru, Karnataka, India"


def test_other_programmes_keep_their_name_instead_of_a_btech_branch():
    profile = parse_profile(_raw(), [{"program": "MBA (Digital Business)", "batch": "2024"}])
    assert (profile["degree"], profile["program"], profile["branch"]) == ("MBA", "MBA (Digital Business)", None)


def test_btech_branch_comes_from_the_programme_name():
    profile = parse_profile(_raw(), [{"program": "B.Tech (CSB)"}])
    assert (profile["degree"], profile["branch"]) == ("B.Tech", "CSB")


def test_form_answers_fill_gaps_linkedin_leaves():
    raw = _raw(location=None, lines=[])
    raw["sections"]["experience"] = {"entries": []}
    profile = parse_profile(raw, [{"company": "Acme", "jobTitle": "Engineer", "location": "Pune, India"}])
    assert (profile["role"], profile["company"], profile["city"]) == ("Engineer", "Acme", "Pune")


def test_description_right_after_the_dates_is_not_a_location():
    [role] = parse_experience([entry("Engineer", "Acme", "2019 - 2020", "Built the pricing service.")])
    assert role["location"] is None
    assert role["description"] == "Built the pricing service."
    [role] = parse_experience([entry("Engineer", "Acme", "2019 - 2020", "Led a team of five engineers on billing")])
    assert role["location"] is None


def test_capture_problem():
    assert capture_problem({"topCard": {}}) == "Could not read the name from the page"
    assert "did not load" in capture_problem({"topCard": {"name": "A"}, "sections": {}})
    assert capture_problem({"topCard": {"name": "A"}, "sections": {"education": {"found": True}}}) is None
