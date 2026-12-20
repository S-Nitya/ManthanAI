"""Run after starting both services locally without an API key."""

from pathlib import Path
from tempfile import TemporaryDirectory
import os
import pandas as pd
from playwright.sync_api import sync_playwright, expect

base = os.getenv("TEST_URL", "http://localhost:3000")
expect.set_options(timeout=45000)
with sync_playwright() as pw, TemporaryDirectory() as folder:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width": 1400, "height": 960})
    page.set_default_timeout(45000)
    page.on("pageerror", lambda e: print("Page error:", e))
    page.on(
        "console", lambda msg: print(msg.text[:200]) if msg.type == "error" else None
    )

    def fit():
        assert page.evaluate(
            "document.documentElement.scrollWidth <= window.innerWidth"
        ), page.url

    def go(path):
        page.goto(base + path)
        page.wait_for_load_state("networkidle")
        fit()

    def shot(name):
        if os.getenv("CAPTURE"):
            page.screenshot(
                full_page=name in ["restaurant", "analyst", "mobile"],
                path=str(Path(os.environ["CAPTURE"]) / (name + ".png")),
            )

    def ask(q):
        page.get_by_label("Question", exact=True).fill(q)
        page.get_by_role("button", name="Send question").click()

    go("/")
    shot("landing")
    page.get_by_text("Explore sample data").click()
    expect(page.get_by_text("244", exact=True).first).to_be_visible()
    shot("dashboard")
    page.get_by_text("Ask AI Analyst").click()
    ask("Show the top 3 days by bill")
    expect(page.locator(".barlayer .point")).to_have_count(3)
    shot("restaurant")
    print("Sample dashboard and chart OK")
    df = pd.DataFrame(
        dict(
            Category=[
                "Books",
                "Music",
                "Technology",
                "Books",
                "Furniture",
                "Grocery",
                "Garden",
            ],
            Sales=[65, 12, 90, 45, 33, 84, 6],
            Profit=[5, 3, 9, 8, 2, 6, None],
        )
    )
    for extension, width in [("csv", 1400), ("xlsx", 390)]:
        page.set_viewport_size({"width": width, "height": 960})
        path = Path(folder) / ("sales." + extension)
        if extension == "csv":
            df.to_csv(path, index=False)
        else:
            df.to_excel(path, index=False)
        go("/dashboard")
        expect(page.get_by_text("Replace file")).to_be_visible()
        page.locator("input[type=file]").set_input_files(path)
        expect(page.get_by_text(path.name, exact=True)).to_be_visible()
        expect(
            page.get_by_text("1 missing value across 1 column", exact=False)
        ).to_be_visible()
        fit()
        page.get_by_text("Ask AI Analyst").click()
        expect(page.get_by_text("What would you like to know?")).to_be_visible()
        ask("Show me the top 5 categories by sales.")
        expect(page.locator("article tbody tr")).to_have_count(5)
        expect(page.locator("article tbody tr").first).to_have_text("Books110")
        expect(page.locator(".barlayer .point")).to_have_count(5)
        expect(page.get_by_text("Books ranks first", exact=False)).to_be_visible()
        fit()
        shot("analyst" if width > 500 else "mobile")
        ask("Now show the bottom 2")
        expect(page.locator("article").first.locator("tbody tr")).to_have_count(2)
        expect(page.locator("article tbody tr").first).to_have_text("Garden6")
        go("/visualizations")
        if extension == "csv":
            for name, selector in [
                ("Bar", ".barlayer .point"),
                ("Line", ".scatterlayer .trace"),
                ("Pie", ".pielayer .slice"),
                ("Histogram", ".barlayer .point"),
                ("Scatter", ".scatterlayer .point"),
            ]:
                page.get_by_role("button", name=name, exact=True).click()
                page.get_by_text("Create chart").click()
                expect(page.locator(selector).first).to_be_attached()
                fit()
                print(name, "OK")
        page.get_by_text("Heatmap").click()
        page.get_by_text("Create chart").click()
        expect(page.locator(".heatmaplayer image")).to_have_count(1)
        fit()
        go("/analyst")
        expect(page.locator("article")).to_have_count(2)
        print(extension, "upload, ranking, follow-up, visualization and history OK")
    page.get_by_label("Delete dataset").click()
    expect(page.get_by_text("Choose file")).to_be_visible()
    for w in [390, 820]:
        page.set_viewport_size({"width": w, "height": 900})
        go("/")
    browser.close()
