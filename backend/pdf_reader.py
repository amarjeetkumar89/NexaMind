import pymupdf


def extract_pdf_pages(pdf_bytes):
    """
    Extract PDF text page-by-page directly from memory.

    The PDF is NOT saved to disk.

    Returns:
        list of dictionaries:
        [
            {
                "page": 1,
                "text": "..."
            },
            ...
        ]
    """
    try:
        document = pymupdf.open(
            stream=pdf_bytes,
            filetype="pdf"
        )

        pages = []

        for page_number, page in enumerate(document, start=1):
            text = page.get_text()

            if text and text.strip():
                pages.append(
                    {
                        "page": page_number,
                        "text": text.strip()
                    }
                )

        document.close()

        print("PDF pages with text:", len(pages))

        return pages

    except Exception as e:
        print(
            "PDF PAGE EXTRACTION ERROR:",
            repr(e)
        )

        return []


def extract_pdf_text(pdf_bytes):
    """
    Extract all PDF text directly from memory.

    This function is kept for compatibility
    with the existing NexaMind code.
    """
    pages = extract_pdf_pages(pdf_bytes)

    if not pages:
        return ""

    all_text = [
        page["text"]
        for page in pages
    ]

    final_text = "\n\n".join(all_text)

    print(
        "Extracted characters:",
        len(final_text)
    )

    return final_text


def chunk_text(
    text,
    chunk_size=1200,
    overlap=200
):
    """
    Split plain text into overlapping chunks.

    This function is kept for compatibility
    with the existing NexaMind code.
    """
    chunks = []

    if not text:
        return chunks

    start = 0

    while start < len(text):

        end = start + chunk_size

        chunk = text[start:end]

        if chunk.strip():
            chunks.append(
                chunk.strip()
            )

        start += chunk_size - overlap

    return chunks