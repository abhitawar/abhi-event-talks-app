# BigQuery Release Hub 🚀

An elegant, glassmorphic dark-themed web dashboard built with Python Flask and plain vanilla HTML, CSS, and JavaScript. The application fetches, parses, aggregates, and filters Google Cloud BigQuery release notes and provides an interactive Twitter (X) Composer to share updates within character limits.

---

## ✨ Features

- **Automated RSS Fetching & Parsing**: Reads the live XML Atom feed from Google Cloud, parsing multi-update entries into distinct, separate cards (e.g., separating *Features*, *Issues*, and *Announcements* under a single date).
- **In-Memory Cache Layer**: Stores feed details locally for 1 hour to prevent redundant external network requests and stay fast.
- **On-Demand Refresh**: Supports force-updating feed cache directly from the UI with interactive status indicators and loading spinners.
- **Client-Side Real-Time Filter**: Filter items by search keyword phrases and select category badges (*Features*, *Announcements*, *Changes*, *Breaking*, *Issues*).
- **Flex Sort Order**: Toggle release note ordering between *Newest First* and *Oldest First*.
- **Share to Twitter (X)**: A custom-composed modal that generates a clean tweet template. It validates character counts dynamically, warning you if you approach X's 280-character limit, and provides a toggle to append the original release link.

---

## 🛠️ Technology Stack

- **Backend**:
  - Python 3
  - [Flask](https://flask.palletsprojects.com/) (Web framework)
  - [Requests](https://requests.readthedocs.io/) (HTTP client scraper)
  - [BeautifulSoup 4](https://www.crummy.com/software/BeautifulSoup/) & `lxml` (XML/HTML parsing)
- **Frontend**:
  - Semantic HTML5
  - Vanilla CSS3 (Glassmorphism design, CSS custom properties, grid layouts, animations)
  - Vanilla JavaScript ES6 (Client-side filtering, state tracking, modals, toast alerts)
  - [FontAwesome 6](https://fontawesome.com/) (Icons)
  - Google Fonts (Outfit & Inter)

---

## 📂 Project Structure

```text
bq-releases-notes/
├── app.py                  # Flask application server (scraping, caching & API endpoints)
├── requirements.txt        # Python library dependencies
├── .gitignore              # Git patterns to exclude
├── templates/
│   └── index.html          # Main HTML structure for the dashboard and compose modal
└── static/
    ├── css/
    │   └── styles.css      # Custom stylesheet defining colors, spacing, and dark theme
    └── js/
        └── app.js          # Main client controller (state logic, search, sort, composer)
```

---

## 🚀 Installation & Getting Started

### 1. Prerequisites
Ensure you have Python 3 installed. You can check this by running:
```bash
python3 --version
```

### 2. Install Dependencies
Run the installation command via Python's package manager:
```bash
python3 -m pip install -r requirements.txt
```

### 3. Run the Local Server
Start the Flask development server:
```bash
python3 app.py
```

By default, the server runs on `http://127.0.0.1:5001`.

### 4. View in Browser
Open your preferred web browser and navigate to:
[**http://127.0.0.1:5001**](http://127.0.0.1:5001)

---

## 🔄 How the Sharing Flow Works

1. Locate a release update card you want to tweet about and click **Tweet Update**.
2. A sleek compose overlay pops up containing a pre-populated tweet draft matching X constraints:
   `BigQuery [Category] (Date): [Description summary] #GoogleCloud #BigQuery [Link]`
3. **Character Constraint Tracking**: The modal tracks the length of your draft. If the draft text exceeds X's **280-character limit**, the counter turns red and the "Post Tweet" action button is disabled to prevent API rejection.
4. Customize the text to your liking, select whether to include the reference link, and click **Post Tweet**.
5. The application redirects you to Twitter's official Web Intent page in a new tab, where your text will be preloaded and ready to publish.
