# **ManthanAI – Data Analytics Agent (LangChain)**

## 🚀 Overview

**ManthanAI** is an intelligent **Data Analytics Agent** built using **LangChain** and LLMs.
It allows users to upload datasets, ask natural-language questions, and automatically generate insights using a combination of:

* Dataframe querying
* Automated analysis
* Summaries & visual explanations

The project demonstrates how LLMs can assist with real-world data analysis without manually writing queries or code each time.

---

## 🧠 Key Features

* **Natural Language Queries**: Ask questions like *“What is the average revenue in 2023?”*
* **CSV Upload Support**: Automatically loads and validates datasets
* **LangChain-Powered Reasoning**: Uses tools, agents, and prompt templates
* **Automated EDA**: Summary stats, null analysis, correlations, and more
* **Extensible Design**: You can plug in your own models, datasets, or tools
* **Notebook Friendly**: Clean Jupyter notebook workflow for experimentation

---

## 📁 Project Structure

```
├── ManthanAI.ipynb          # Main Jupyter notebook for the analytics agent
├── data/                    # Place datasets here
├── README.md                # Project documentation
└── requirements.txt         # Python dependencies
```
## 🛠️ Tech Stack

| Component      | Technology                                 |
| -------------- | ------------------------------------------ |
| Language Model | OpenAI / Any LLM compatible with LangChain |
| Framework      | LangChain                                  |
| Notebook       | Jupyter                                    |
| Data           | CSV (Pandas DataFrame backend)             |

---

## 📌 Recommended Dataset for Testing

If you need a decent-sized CSV:

**“Superstore Sales Dataset” (~50,000 rows)**
Search: *superstore dataset csv* (kaggle)
Perfect for analytics use-cases.

---

*Developed by Nitya Singh.*