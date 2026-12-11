# ==========================================
# Chat-based PDF Document Search
# ==========================================

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from backend.pdf_reader import chunk_text


# ==========================================
# DOCUMENT DATA
# ==========================================

# Every chat gets its own document/index.
#
# Each chunk also keeps its PDF page number.
#
# Example:
#
# documents_by_chat = {
#
#     "chat_1": {
#         "filename": "...",
#         "text": "...",
#         "chunks": [...],
#         "vectorizer": ...,
#         "chunk_vectors": ...
#     }
# }

documents_by_chat = {}


# ==========================================
# CREATE PAGE-AWARE CHUNKS
# ==========================================

def create_page_chunks(
    pages,
    chunk_size=1200,
    overlap=200
):
    """
    Create text chunks while preserving
    the PDF page number for every chunk.

    Input:
        pages = [
            {
                "page": 1,
                "text": "..."
            },
            {
                "page": 2,
                "text": "..."
            }
        ]

    Output:
        [
            {
                "page": 1,
                "text": "..."
            },
            {
                "page": 2,
                "text": "..."
            }
        ]
    """

    chunks = []

    if not pages:
        return chunks

    for page_data in pages:

        page_number = page_data.get(
            "page"
        )

        page_text = page_data.get(
            "text",
            ""
        )

        if not page_text or not page_text.strip():
            continue

        page_chunks = chunk_text(
            page_text,
            chunk_size=chunk_size,
            overlap=overlap
        )

        for chunk in page_chunks:

            chunks.append(
                {
                    "page": page_number,
                    "text": chunk
                }
            )

    return chunks


# ==========================================
# LOAD DOCUMENT
# ==========================================

def load_document(
    chat_id,
    filename,
    text,
    pages=None
):

    if not text or not text.strip():

        return False


    # --------------------------------------
    # Create chunks
    # --------------------------------------

    if pages:

        chunks = create_page_chunks(
            pages
        )

    else:

        # Compatibility fallback.
        #
        # This keeps the function working
        # if some older code calls load_document
        # without page information.

        plain_chunks = chunk_text(
            text
        )

        chunks = [

            {
                "page": None,
                "text": chunk
            }

            for chunk in plain_chunks

        ]


    if not chunks:

        return False


    # --------------------------------------
    # Text used by TF-IDF
    # --------------------------------------

    chunk_texts = [

        chunk["text"]

        for chunk in chunks

    ]


    # --------------------------------------
    # Create TF-IDF index
    # --------------------------------------

    print(
        f"Creating PDF search index "
        f"for chat: {chat_id}"
    )


    vectorizer = TfidfVectorizer(

        stop_words="english",

        ngram_range=(1, 2),

        sublinear_tf=True

    )


    chunk_vectors = (
        vectorizer.fit_transform(
            chunk_texts
        )
    )


    # --------------------------------------
    # Store everything under this chat ID
    # --------------------------------------

    documents_by_chat[
        chat_id
    ] = {

        "filename":
            filename,

        "text":
            text,

        "chunks":
            chunks,

        "vectorizer":
            vectorizer,

        "chunk_vectors":
            chunk_vectors
    }


    print(
        f"PDF search index created "
        f"for chat: {chat_id}"
    )


    print(
        f"Total chunks: {len(chunks)}"
    )


    return True


# ==========================================
# CLEAR DOCUMENT
# ==========================================

def clear_document(chat_id):

    if chat_id in documents_by_chat:

        del documents_by_chat[
            chat_id
        ]


    print(
        f"PDF search index removed "
        f"for chat: {chat_id}"
    )


# ==========================================
# CHECK DOCUMENT
# ==========================================

def has_document(chat_id):

    return (
        chat_id in documents_by_chat

        and bool(
            documents_by_chat[
                chat_id
            ].get("text")
        )
    )


# ==========================================
# GET CURRENT DOCUMENT
# ==========================================

def get_current_document(chat_id):

    if not has_document(chat_id):

        return {

            "filename": None,

            "text": ""
        }


    document = documents_by_chat[
        chat_id
    ]


    return {

        "filename":
            document["filename"],

        "text":
            document["text"]
    }


# ==========================================
# SEARCH DOCUMENT
# ==========================================

def search_document(
    chat_id,
    query,
    top_k=5
):

    # --------------------------------------
    # Make sure this chat has a PDF
    # --------------------------------------

    if not has_document(chat_id):

        return []


    document = documents_by_chat[
        chat_id
    ]


    vectorizer = document[
        "vectorizer"
    ]

    chunk_vectors = document[
        "chunk_vectors"
    ]

    chunks = document[
        "chunks"
    ]

    filename = document[
        "filename"
    ]


    # --------------------------------------
    # Convert query into vector
    # --------------------------------------

    query_vector = (
        vectorizer.transform(
            [query]
        )
    )


    # --------------------------------------
    # Calculate similarity
    # --------------------------------------

    similarities = cosine_similarity(

        query_vector,

        chunk_vectors

    )[0]


    # --------------------------------------
    # Extra keyword matching
    # --------------------------------------

    query_words = [

        word.lower()

        for word in query.split()

        if len(word) > 2

    ]


    scores = []


    for index, similarity in enumerate(
        similarities
    ):

        text_lower = chunks[
            index
        ][
            "text"
        ].lower()


        score = float(
            similarity
        )


        # Small bonus for exact
        # keyword presence

        for word in query_words:

            if word in text_lower:

                score += 0.03


        scores.append(
            score
        )


    # --------------------------------------
    # Get top results
    # --------------------------------------

    top_indices = sorted(

        range(
            len(scores)
        ),

        key=lambda i:
            scores[i],

        reverse=True

    )[:top_k]


    results = []


    for index in top_indices:

        results.append({

            "score":
                scores[index],

            "filename":
                filename,

            "page":
                chunks[index][
                    "page"
                ],

            "text":
                chunks[index][
                    "text"
                ]

        })


    return results


# ==========================================
# CLEAR ALL DOCUMENTS
# ==========================================

def clear_all_documents():

    global documents_by_chat

    documents_by_chat = {}


    print(
        "All PDF search indexes "
        "removed from memory."
    )