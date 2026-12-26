"""Read a yoga manual with Sarvam Document AI: python read_manual.py manual.pdf"""
import io
import sys
import time
import urllib.request
import zipfile

from pypdf import PdfReader, PdfWriter

from common import OUT, client

MAX_PAGES = 20  # Document AI's limit for one job

sarvam = client()
pages = PdfReader(sys.argv[1]).pages
text = []
for start in range(0, len(pages), MAX_PAGES):
    part = PdfWriter()
    for page in pages[start : start + MAX_PAGES]:
        part.add_page(page)
    pdf = io.BytesIO()
    part.write(pdf)
    pdf.seek(0)

    job = sarvam.doc_ai.parse(file=[("part.pdf", pdf, "application/pdf")], language="en-IN", output_format="md")
    deadline = time.time() + 300
    while (status := sarvam.doc_ai.get_status(job_id=job.job_id).status) not in ("completed", "partially_completed", "failed", "rejected"):
        if time.time() > deadline:
            raise SystemExit(f"Pages from {start + 1}: no result after 5 minutes")
        time.sleep(4)
    print(f"Pages from {start + 1}: {status}")
    if "completed" not in status:
        raise SystemExit(1)

    url = sarvam.doc_ai.get_download_url(job_id=job.job_id).url
    with zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(url).read())) as z:
        text += [z.read(n).decode() for n in sorted(z.namelist()) if n.endswith(".md")]

(OUT / "manual.md").write_text("\n\n".join(text))
print("Saved out/manual.md")
