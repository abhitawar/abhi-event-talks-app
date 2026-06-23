import os
import time
import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# In-memory cache for parsed release notes
feed_cache = {
    "data": None,
    "last_fetched": 0,
    "expires_after": 3600  # 1 hour
}

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_entry_content(entry_title, content_html, link):
    """
    Parses an Atom entry's HTML content and splits it into discrete updates
    based on h3 headers (e.g. Feature, Issue, Changed, etc.)
    """
    soup = BeautifulSoup(content_html, "html.parser")
    updates = []
    
    # Check for content before the first h3 header (if any)
    first_h3 = soup.find("h3")
    if first_h3:
        prev_siblings = []
        curr = first_h3.previous_sibling
        while curr:
            if curr.name:
                prev_siblings.insert(0, curr)
            curr = curr.previous_sibling
        
        if prev_siblings:
            pre_soup = BeautifulSoup("", "html.parser")
            for sibling in prev_siblings:
                pre_soup.append(sibling)
            updates.append({
                "heading": "General",
                "content_html": str(pre_soup),
                "content_text": pre_soup.get_text().strip()
            })
            
    # Parse items grouped under each h3 heading
    h3s = soup.find_all("h3")
    for idx, h3 in enumerate(h3s):
        heading = h3.text.strip()
        siblings = []
        curr = h3.next_sibling
        while curr and curr.name != "h3":
            if curr.name:
                siblings.append(curr)
            curr = curr.next_sibling
        
        update_soup = BeautifulSoup("", "html.parser")
        for sibling in siblings:
            update_soup.append(sibling)
            
        updates.append({
            "heading": heading,
            "content_html": str(update_soup),
            "content_text": update_soup.get_text().strip()
        })
        
    # If no h3 tags were found, treat the whole content as one update
    if not h3s:
        updates.append({
            "heading": "Release Note",
            "content_html": str(soup),
            "content_text": soup.get_text().strip()
        })
        
    # Add unique IDs and individual link parameters to each update
    for idx, update in enumerate(updates):
        safe_heading = "".join(c for c in update["heading"] if c.isalnum())
        # e.g., June_23_2026_0_Feature
        update["id"] = f"{entry_title.replace(' ', '_').replace(',', '')}_{idx}_{safe_heading}"
        update["link"] = link
        
    return updates

def fetch_and_parse_feed():
    """
    Fetches the BigQuery Release Notes RSS/Atom feed and parses it.
    """
    headers = {
        "User-Agent": "BigQueryReleaseNotesViewer/1.0 (Flask Web App)"
    }
    
    try:
        response = requests.get(FEED_URL, headers=headers, timeout=10)
        response.raise_for_status()
    except requests.RequestException as e:
        print(f"Error fetching feed: {e}")
        raise
        
    soup = BeautifulSoup(response.content, features="xml")
    entries = soup.find_all("entry")
    
    parsed_notes = []
    
    for entry in entries:
        title = entry.find("title").text.strip()
        updated = entry.find("updated").text.strip()
        link = entry.find("link")["href"] if entry.find("link") else ""
        content_html = entry.find("content").text
        
        updates = parse_entry_content(title, content_html, link)
        
        parsed_notes.append({
            "date": title,
            "date_iso": updated,
            "link": link,
            "updates": updates
        })
        
    return parsed_notes

def get_notes(force_refresh=False):
    """
    Gets notes from cache or fetches them if expired/requested.
    """
    now = time.time()
    
    if (force_refresh or 
        feed_cache["data"] is None or 
        (now - feed_cache["last_fetched"]) > feed_cache["expires_after"]):
        
        try:
            feed_cache["data"] = fetch_and_parse_feed()
            feed_cache["last_fetched"] = now
        except Exception as e:
            # If fetch fails but we have stale cache, fall back to it
            if feed_cache["data"] is not None:
                print(f"Fetch failed, returning stale cache due to error: {e}")
            else:
                raise e
                
    return feed_cache["data"], feed_cache["last_fetched"]

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/notes")
def api_notes():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    try:
        notes, last_fetched = get_notes(force_refresh=force_refresh)
        return jsonify({
            "status": "success",
            "last_fetched": time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime(last_fetched)),
            "notes": notes
        })
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5001, debug=True)
