# ==========================================
# Chat-based PDF RAG
# ==========================================

import os
from pathlib import Path

from dotenv import load_dotenv
from groq import Groq

from backend import document_search


# ==========================================
# ENVIRONMENT
# ==========================================

BASE_DIR = Path(
    __file__
).resolve().parent.parent


load_dotenv(
    BASE_DIR / ".env"
)


GROQ_API_KEY = os.getenv(
    "GROQ_API_KEY"
)

if not GROQ_API_KEY:

    raise ValueError(
        "GROQ_API_KEY not found in .env"
    )


# ==========================================
# GROQ CLIENT
# ==========================================

client = Groq(
    api_key=GROQ_API_KEY
)


MODEL_NAME = "openai/gpt-oss-20b"

# ==========================================
# ASK PDF
# ==========================================

def ask_document(
    chat_id,
    question
):

    print(
        f"\nSearching PDF "
        f"for chat: {chat_id}"
    )


    # ======================================
    # SEARCH ONLY THIS CHAT'S PDF
    # ======================================

    results = (
        document_search.search_document(

            chat_id,

            question,

            top_k=5
        )
    )


    if not results:

        print(
            "No PDF search results found."
        )

        return None


    # ======================================
    # DISPLAY SEARCH RESULTS
    # ======================================

    print(
        "\nTop search results:"
    )


    for i, result in enumerate(

        results,

        start=1

    ):

        print(

            f"{i}. Score: "
            f"{result['score']:.3f}"

        )


    # ======================================
    # KEEP RELEVANT RESULTS
    # ======================================

    relevant_results = [

        result

        for result in results

        if result["score"] >= 0.05
    ]


    # ======================================
    # BROAD PDF QUESTION FALLBACK
    # ======================================

    if not relevant_results:

        print(
            "No strong keyword match found."
        )

        print(
            "Using top PDF chunks "
            "for broad PDF question."
        )

        relevant_results = results


    # ======================================
    # BUILD CONTEXT
    # ======================================

    context_parts = []


    for result in relevant_results:

        page_number = result.get(
            "page"
        )


        # Debug information

        print(
            "SOURCE RESULT:",
            result
        )


        if page_number is not None:

            source_label = (
                f"Page {page_number}"
            )

        else:

            source_label = (
                "Page information unavailable"
            )


        context_parts.append(

            f"[{source_label}]\n"
            f"{result['text']}"

        )


    context = (

        "\n\n"
        "-------------------------"
        "\n\n"

    ).join(

        context_parts

    )


    # ======================================
    # GEMINI PROMPT
    # ======================================

    prompt = f"""
You are a PDF question-answering assistant.

Answer the user's question using ONLY
the information present in the uploaded PDF
content below.

Rules:

1. Use only the uploaded PDF content.
2. Do not use outside knowledge.
3. Do not guess or invent information.
4. Give a clear and simple answer.
5. If the answer is not available in the
   provided PDF content, say:

"I could not find this information in the uploaded PDF."

6. If the question asks for a summary,
   summarize the available PDF content.
7. If the question asks what topics are
   covered, list the topics that can be
   identified from the provided PDF content.
8. If page information is provided, mention
   the relevant page number when useful.
9. Do not claim information from a page
   that is not present in the provided context.

UPLOADED PDF CONTENT:

{context}

USER QUESTION:

{question}
"""


    # ======================================
    # SEND PDF CONTEXT TO GROQ
    # ======================================

    print(
        "\nSending PDF context to Groq..."
    )

    # ======================================
    # SAFE GROQ ERROR HANDLING
    # ======================================

    answer = None

    try:
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.2,
            max_tokens=1024
        )
        answer = response.choices[0].message.content or ""
    except Exception as e:
        print(
            "PDF GROQ ERROR:",
            repr(e),
            flush=True
        )
        return (
            "⚠️ The PDF AI service is temporarily "
            "unavailable. Please try again in a few minutes."
        )

    if not answer:
        return (
            "I could not generate an answer "
            "from the uploaded PDF."
        )

    answer = answer.strip()

    # ======================================
    # GET PDF NAME
    # ======================================

    document = (
        document_search.get_current_document(
            chat_id
        )
    )


    filename = document[
        "filename"
    ]


    # ======================================
    # BUILD SOURCE INFORMATION
    # ======================================

    source_lines = []

    seen_sources = set()


    for result in relevant_results:

        page_number = result.get(
            "page"
        )


        if page_number is not None:

            source = (
                f"📄 Page {page_number}"
            )


            if source not in seen_sources:

                source_lines.append(
                    source
                )

                seen_sources.add(
                    source
                )


    # ======================================
    # FINAL SOURCE TEXT
    # ======================================

    source_text = (

        "\n".join(
            source_lines
        )

        if source_lines

        else

        "📄 Page information unavailable"
    )


    # ======================================
    # FINAL ANSWER
    # ======================================

    return (

        f"{answer}\n\n"

        f"📚 Source PDF:\n"

        f"- {filename}\n"

        f"{source_text}"
    )