# ==========================================
# NexaMind Persistent Memory
# ==========================================

import json
from pathlib import Path


# ==========================================
# MEMORY FILE
# ==========================================

BASE_DIR = (
    Path(__file__)
    .resolve()
    .parent
    .parent
)

MEMORY_FILE = (
    BASE_DIR / "memory.json"
)


# ==========================================
# LOAD MEMORY
# ==========================================

def load_memory():
    """
    Load all saved NexaMind memories.
    """

    if not MEMORY_FILE.exists():
        return {}

    try:

        with open(
            MEMORY_FILE,
            "r",
            encoding="utf-8"
        ) as file:

            return json.load(file)

    except Exception as e:

        print(
            "MEMORY LOAD ERROR:",
            repr(e)
        )

        return {}


# ==========================================
# SAVE MEMORY
# ==========================================

def save_memory(memory):
    """
    Save all NexaMind memories.
    """

    try:

        with open(
            MEMORY_FILE,
            "w",
            encoding="utf-8"
        ) as file:

            json.dump(
                memory,
                file,
                indent=4,
                ensure_ascii=False
            )

        print(
            "Memory saved successfully."
        )

    except Exception as e:

        print(
            "MEMORY SAVE ERROR:",
            repr(e)
        )


# ==========================================
# GET CHAT MEMORY
# ==========================================

def get_memory(chat_id):
    """
    Get memory for a specific chat.
    """

    memory = load_memory()

    return memory.get(
        chat_id,
        []
    )


# ==========================================
# ADD MEMORY
# ==========================================

def add_memory(
    chat_id,
    fact
):
    """
    Add a new memory for a chat.
    """

    memory = load_memory()

    if chat_id not in memory:

        memory[chat_id] = []

    if fact not in memory[chat_id]:

        memory[chat_id].append(
            fact
        )

    save_memory(
        memory
    )


# ==========================================
# CLEAR MEMORY
# ==========================================

def clear_memory(chat_id):
    """
    Delete all memories for a chat.
    """

    memory = load_memory()

    if chat_id in memory:

        del memory[chat_id]

        save_memory(
            memory
        )


# ==========================================
# TEST MEMORY
# ==========================================

if __name__ == "__main__":

    test_chat_id = "memory-test-1"

    add_memory(
        test_chat_id,
        "My favorite programming language is Python."
    )

    print(
        "Saved memory:"
    )

    print(
        get_memory(test_chat_id)
    )