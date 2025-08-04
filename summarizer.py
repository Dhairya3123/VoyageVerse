# summarizer.py
import sys
import json
from transformers import pipeline

summarizer = pipeline("summarization", model="facebook/bart-large-cnn")

def summarize_reviews(text):
    text = text.strip()
    if not text:
        return "No reviews available to summarize yet."

    summary = summarizer(text, max_length=50, min_length=30, do_sample=False)
    return summary[0]['summary_text']

if __name__ == "__main__":
    data = sys.stdin.read()
    data_dict = json.loads(data)
    reviews_text = " ".join(data_dict.get("comments", []))
    summary = summarize_reviews(reviews_text)
    print(summary)
