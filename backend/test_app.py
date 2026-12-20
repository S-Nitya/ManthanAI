import io, unittest, os
import pandas as pd
from fastapi.testclient import TestClient
from app.main import app, sessions, TTL


class TestFlow(unittest.TestCase):
    def setUp(self):
        os.environ.pop("OPENAI_API_KEY", None)
        sessions.clear()
        self.client = TestClient(app)
        self.df = pd.DataFrame(
            {
                "Category": [
                    "Technology",
                    "Food",
                    "Books",
                    "Books",
                    "Music",
                    "Clothing",
                    "Other",
                ],
                "Region": ["South", "West", "South", "West", "West", "West", "South"],
                "Sales": [25, 100, 30, 80, 12, 50, 4],
                "Profit": [3, 4, 5, None, 2, 3, 6],
                "Date": ["2025-01-01"] * 4 + ["2025-02-01"] * 3,
            }
        )

    def upload(self, excel=False):
        b = io.BytesIO()
        if excel:
            self.df.to_excel(b, index=False)
        else:
            self.df.to_csv(b, index=False)
        r = self.client.post(
            "/upload",
            files={"file": ("orders.xlsx" if excel else "orders.csv", b.getvalue())},
        )
        self.assertEqual(r.status_code, 200, r.text)
        self.token = r.json()["token"]
        self.headers = {"Authorization": "Bearer " + self.token}
        return r.json()

    def ask(self, q):
        r = self.client.post("/chat", json={"question": q}, headers=self.headers)
        self.assertEqual(r.status_code, 200, r.text)
        return r.json()

    def flow(self, excel):
        d = self.upload(excel)
        self.assertEqual((d["rows"], d["missing"]), (7, 1))
        a = self.ask("Show me the top 5 categories by sales.")
        self.assertEqual(a["figure"]["data"][0]["y"], [110, 100, 50, 25, 12])
        self.assertEqual(a["table"][0]["Category"], "Books")
        self.assertEqual(
            self.ask("Now show the bottom 2")["figure"]["data"][0]["y"], [4, 12]
        )
        self.assertIn(
            "3.",
            self.ask(
                "For the 'Technology' Category in the 'South' Region, what was the average 'Profit'?"
            )["answer"],
        )

    def test_csv(self):
        self.flow(False)

    def test_excel(self):
        self.flow(True)

    def test_charts(self):
        self.upload()
        for q, t in [
            ("monthly sales trends", "scatter"),
            ("pie chart of sales by category", "pie"),
            ("scatter sales profit", "scatter"),
            ("correlations", "heatmap"),
            ("sales histogram", "bar"),
        ]:
            self.assertEqual(self.ask(q)["figure"]["data"][0]["type"], t)

    def test_limits(self):
        self.upload()
        self.assertEqual(self.client.get("/dataset").status_code, 401)
        for f in [
            ("a.exe", b"bad"),
            ("a.xlsx", b"fake"),
            ("a.csv", b"A,A\n1,2"),
            ("a.csv", b"a" * (5 * 1024**2 + 1)),
        ]:
            self.assertGreaterEqual(
                self.client.post("/upload", files={"file": f}).status_code, 400
            )
        self.assertEqual(
            self.client.post(
                "/chart", headers=self.headers, json={"operation": "exec"}
            ).status_code,
            422,
        )
        sessions[self.token]["time"] -= TTL
        self.assertEqual(
            self.client.get("/dataset", headers=self.headers).status_code, 401
        )

    def test_dataset_isolation(self):
        self.upload()
        first = self.headers
        self.ask("Top 5 categories by sales")
        self.df = self.df.head(2)
        self.upload()
        self.assertEqual(self.client.get("/dataset", headers=first).json()["rows"], 7)
        self.assertEqual(
            self.client.get("/dataset", headers=self.headers).json()["rows"], 2
        )
        self.assertEqual(
            self.client.post(
                "/chat", json={"question": "Now bottom 2"}, headers=self.headers
            ).status_code,
            422,
        )
        self.assertEqual(self.client.delete("/dataset", headers=first).status_code, 200)
        self.assertEqual(self.client.get("/dataset", headers=first).status_code, 401)
        self.assertEqual(
            self.client.get("/statistics", headers=self.headers).status_code, 200
        )

    def test_original_notebook(self):
        self.upload()
        self.assertEqual(
            self.ask("What is the total sum of the Sales column?")["table"][0][
                "Sum of Sales"
            ],
            301,
        )
        self.assertEqual(
            self.ask("Which region has the most customer orders (row count)?")["table"][
                0
            ]["Rows"],
            4,
        )
        self.assertEqual(
            self.ask("Which category generates the highest revenue?")["table"][0][
                "Category"
            ],
            "Books",
        )
        self.assertEqual(
            self.ask("What about profit instead?")["table"][0]["Sum of Profit"], 6
        )
