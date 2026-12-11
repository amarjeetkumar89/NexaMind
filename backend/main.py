# ==========================================
# MINI AI AGENT - FASTAPI BACKEND
# Chat-isolated PDF + Image support
# ==========================================

import os
from pathlib import Path
import base64
from typing import Optional

from dotenv import load_dotenv

from fastapi import (
    FastAPI,
    File,
    Form,
    HTTPException,
    UploadFile
)
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel, Field

from google import genai
from groq import Groq
from google.genai import types
from backend.tools import (
    calculator,
    get_current_datetime,
    get_weather,
    
)

from backend import (
    attachment_store,
    document_search,
    memory
)

from backend.pdf_reader import (
    extract_pdf_pages
)
from backend.rag import (
    ask_document
)


# ==========================================
# ENVIRONMENT
# ==========================================

BASE_DIR = (
    Path(__file__)
    .resolve()
    .parent
    .parent
)

load_dotenv(
    BASE_DIR / ".env"
)


GEMINI_API_KEY = os.getenv(
    "GEMINI_API_KEY"
)


if not GEMINI_API_KEY:

    raise ValueError(
        "GEMINI_API_KEY not found in .env"
    )
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY not found in .env")


# ==========================================
# GEMINI CLIENT
# ==========================================

client = genai.Client(
    api_key=GEMINI_API_KEY
)
groq_client = Groq(api_key=GROQ_API_KEY)

MODEL_NAME = (
    "gemini-3.5-flash-lite"
)

# ==========================================
# GLOBAL MEMORY KEY
# ==========================================

GLOBAL_MEMORY_KEY = "default_user"
# ==========================================
# FASTAPI APP
# ==========================================

app = FastAPI(
    title="Mini AI Agent",
    version="1.0.0"
)


# ==========================================
# CORS
# ==========================================

app.add_middleware(

    CORSMiddleware,

    allow_origins=["*"],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)


# ==========================================
# REQUEST MODEL
# ==========================================

class ChatRequest(BaseModel):

    chat_id: str

    message: str

    history: list = Field(default_factory=list)


# ==========================================
# HELPER:
# SIMPLE CONVERSATION
# ==========================================

def is_simple_conversation(
    question: str
):

    text = (
        question
        .strip()
        .lower()
    )


    simple_messages = {

        "hi",
        "hello",
        "hey",
        "hii",
        "hiii",
        "thanks",
        "thank you",
        "ok",
        "okay",
        "good morning",
        "good afternoon",
        "good evening",
        "good night"
    }


    return text in simple_messages


# ==========================================
# HELPER:
# DOCUMENT QUESTION
# ==========================================

# ==========================================
# HELPER:
# DOCUMENT QUESTION
# ==========================================

def looks_like_document_question(
    question: str
):

    text = (
        question
        .strip()
        .lower()
    )


    keywords = [

        # PDF / document words
        "pdf",
        "document",
        "uploaded",
        "file",
        "chapter",
        "page",
        "according to",
        "in this pdf",
        "in the pdf",
        "this document",
        "this file",
        "from the pdf",
        "from this document",

        # Common PDF question words
        "absent",
        "present",
        "student",
        "students",
        "roll number",
        "roll no",
        "marks",
        "mark",
        "exam",
        "examination",
        "practical",
        "subject",
        "chemistry",
        "physics",
        "biology",
        "name",
        "names",

        # Summary / information
        "summarize",
        "summary",
        "summarise",
        "information",
        "info",
        "details",
        "list",
        "mentioned",
        "listed",
        "covered",
        "topics covered"
    ]


    return any(
        keyword in text
        for keyword in keywords
    )

# ==========================================
# HELPER:
# IMAGE QUESTION
# ==========================================

def looks_like_image_question(
    question: str
):

    text = (
        question
        .strip()
        .lower()
    )
    keywords = [

        "image",
        "picture",
        "photo",
        "screenshot",
        "diagram",
        "shown",
        "visible",
        "read this",
        "what is shown",
        "what does this show",
        "what is in this",
        "what is in the image",
        "what is in the picture",
        "what is in the photo",
        "describe this",
        "describe the image",
        "describe the picture",
        "describe the photo",
        "explain this image",
        "explain this picture",
        "explain this photo",
        "analyze this image",
        "analyze the image",
        "analyze this picture",
        "analyze the picture",
        "what can you see",
        "what do you see",
        "read the image",
        "read the picture",
        "text in image",
        "text in picture",
        "ocr"
    
    ]


    return any(
        keyword in text
        for keyword in keywords
    )



# HELPER:
# EXPLICIT MEMORY REQUEST
# ==========================================

def save_explicit_memory(
    chat_id: str,
    question: str
):
    """
    Save a memory only when the user
    explicitly asks NexaMind to remember it.
    """

    text = question.strip()

    lower_text = text.lower()

    triggers = [
        "remember that ",
        "remember this",
        "remember ",
        "save this",
        "save that ",
        "save this in memory",
        "store this",
        "store that "
    ]

    memory_fact = None

    for trigger in triggers:

        if lower_text.startswith(
            trigger
        ):

            memory_fact = text[
                len(trigger):
            ].strip()

            break



    if not memory_fact:

        return False

    memory.add_memory(
    GLOBAL_MEMORY_KEY,
    memory_fact
)

    print(
        "\nNexaMind memory saved:"
    )

    print(
        f"- {memory_fact}"
    )

    return True


# ==========================================
# GROQ LOCAL TOOL DEFINITIONS
# ==========================================

GROQ_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "calculator",
            "description": "Perform basic arithmetic calculations.",
            "parameters": {
                "type": "object",
                "properties": {
                    "a": {
                        "type": "number",
                        "description": "First number"
                    },
                    "b": {
                        "type": "number",
                        "description": "Second number"
                    },
                    "operation": {
                        "type": "string",
                        "enum": [
                            "add",
                            "subtract",
                            "multiply",
                            "divide"
                        ],
                        "description": "Arithmetic operation to perform"
                    }
                },
                "required": [
                    "a",
                    "b",
                    "operation"
                ]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_current_datetime",
            "description": "Get the current date and time.",
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": "Get the current weather for a city.",
            "parameters": {
                "type": "object",
                "properties": {
                    "city": {
                        "type": "string",
                        "description": "Name of the city"
                    }
                },
                "required": [
                    "city"
                ]
            }
        }
    }
]
# ==========================================
# GROQ TOOL EXECUTION
# ==========================================

def execute_groq_tool(tool_name, arguments):
    try:

        if tool_name == "calculator":
            return calculator(
                arguments["a"],
                arguments["b"],
                arguments["operation"]
            )

        if tool_name == "get_current_datetime":
            return get_current_datetime()

        if tool_name == "get_weather":
            return get_weather(
                arguments["city"]
            )

        return f"Unknown tool: {tool_name}"

    except Exception as e:
        print(
            f"Tool execution error ({tool_name}): {e}"
        )

        return f"Tool execution failed: {tool_name}"

# ==========================================
# SMART LOCAL TOOL ROUTING
# ==========================================

def detect_local_tool(question):
    q = question.lower().strip()

    # ------------------------------------------
    # DATE / TIME
    # ------------------------------------------

    time_keywords = [
        "current time",
        "current date",
        "date and time",
        "date & time",
        "what time is it",
        "what is the time",
        "what's the time",
        "today's date",
        "todays date"
    ]

    if any(keyword in q for keyword in time_keywords):
        return {
            "tool": "get_current_datetime",
            "arguments": {}
        }

    # ------------------------------------------
    # WEATHER
    # ------------------------------------------

    weather_keywords = [
        "weather",
        "temperature",
        "forecast"
    ]

    if any(keyword in q for keyword in weather_keywords):

        city = None

        patterns = [
            "weather in ",
            "weather at ",
            "weather of ",
            "temperature in ",
            "temperature at ",
            "temperature of ",
            "forecast in ",
            "forecast for "
        ]

        for pattern in patterns:
            if pattern in q:
                city = q.split(pattern, 1)[1].strip().rstrip("?.!,")
                break

        if city:
            return {
                "tool": "get_weather",
                "arguments": {
                    "city": city
                }
            }

    # ------------------------------------------
    # CALCULATOR
    # ------------------------------------------

    calculator_patterns = [
        r"^\s*\d+(\.\d+)?\s*[\+\-\*\/]\s*\d+(\.\d+)?\s*$",
        r"^\s*what is\s+\d+(\.\d+)?\s*[\+\-\*\/]\s*\d+(\.\d+)?\s*\??\s*$",
        r"^\s*calculate\s+\d+(\.\d+)?\s*[\+\-\*\/]\s*\d+(\.\d+)?\s*$"
    ]

    import re

    for pattern in calculator_patterns:

        match = re.match(pattern, q)

        if match:
            expression = q

            expression = expression.replace(
                "what is", ""
            )

            expression = expression.replace(
                "calculate", ""
            )

            expression = expression.replace(
                "?", ""
            ).strip()

            operator = None

            for op in ["+", "-", "*", "/"]:
                if op in expression:
                    operator = op
                    break

            if operator:

                parts = expression.split(operator)

                if len(parts) == 2:

                    try:
                        a = float(parts[0].strip())
                        b = float(parts[1].strip())

                        operation_map = {
                            "+": "add",
                            "-": "subtract",
                            "*": "multiply",
                            "/": "divide"
                        }

                        return {
                            "tool": "calculator",
                            "arguments": {
                                "a": a,
                                "b": b,
                                "operation": operation_map[operator]
                            }
                        }

                    except ValueError:
                        pass

    # ------------------------------------------
    # NO LOCAL TOOL
    # ------------------------------------------

    return None
    
def ask_groq(chat_id, question, history):
    try:
        import json

        messages = []

        # ==========================================
        # SYSTEM INSTRUCTION
        # ==========================================

        messages.append({
            "role": "system",
            "content": (
                "You are NexaMind, a helpful AI assistant. "

                "Use browser search when the user asks for current, "
                "recent, latest, today's, live, real-time, news, "
                "or otherwise time-sensitive information. "

                "For stable general-knowledge questions, answer normally "
                "without unnecessary web search. "
                "Always use the calculator tool for arithmetic calculations. "
                 "Do not calculate arithmetic mentally when the calculator tool "
                "is available. "

                "Use the available local tools when useful, especially "
                
                "calculator for arithmetic, "
                "get_current_datetime for date/time, "
                "and get_weather for weather questions. "

                "You may use tools in multiple steps when a task "
                "requires more than one tool call. "

                "After receiving a tool result, reason about whether "
                "another tool is required before giving the final answer. "

                "When browser search is used, base the answer on "
                "the retrieved information and preserve useful "
                "source citations."
            )
        })

        # ==========================================
        # NexaMind PERSISTENT MEMORY
        # ==========================================

        saved_memories = memory.get_memory(
            GLOBAL_MEMORY_KEY
        )

        if saved_memories:

            memory_text = "\n".join(
                f"- {fact}"
                for fact in saved_memories
            )

            messages.append({
                "role": "system",
                "content": (
                    "These are facts the user explicitly asked "
                    "NexaMind to remember. Use them when relevant "
                    "to the user's question:\n"
                    f"{memory_text}"
                )
            })

        # ==========================================
        # PREVIOUS CONVERSATION
        # ==========================================

        recent_history = history[-10:]

        for item in recent_history:

            role = item.get("role")
            content = item.get("content")

            if role in ["user", "assistant"] and content:

                messages.append({
                    "role": role,
                    "content": content
                })

        # ==========================================
        # CURRENT QUESTION
        # ==========================================

        messages.append({
            "role": "user",
            "content": question
        })

        # ==========================================
        # TOOL DEFINITIONS
        # ==========================================

        available_tools = [
            {
                "type": "browser_search"
            },
            *GROQ_TOOLS
        ]

        # ==========================================
        # AGENT LOOP
        # ==========================================

        MAX_TOOL_ROUNDS = 2

        for round_number in range(
            MAX_TOOL_ROUNDS + 1
        ):

            print(
                f"\nNexaMind agent round: "
                f"{round_number + 1}"
            )

            # --------------------------------------
            # Ask Groq
            # --------------------------------------

            response = (
                groq_client
                .chat
                .completions
                .create(
                    model="openai/gpt-oss-20b",
                    messages=messages,
                    tools=available_tools,
                    tool_choice="auto",
                    reasoning_effort="low",
                    max_completion_tokens=1024
                )
            )

            assistant_message = (
                response
                .choices[0]
                .message
            )

            # --------------------------------------
            # Check local function tool calls
            # --------------------------------------

            tool_calls = []

            if assistant_message.tool_calls:

                for tool_call in (
                    assistant_message.tool_calls
                ):

                    # Only handle our local
                    # function tools here.
                    if getattr(
                        tool_call,
                        "function",
                        None
                    ):

                        tool_calls.append(
                            tool_call
                        )

            # --------------------------------------
            # No local tool call
            # --------------------------------------

            if not tool_calls:

                if assistant_message.content:

                    return (
                        assistant_message
                        .content
                        .strip()
                    )

                return (
                    "I couldn't generate "
                    "a response."
                )

            # --------------------------------------
            # Add assistant tool-call message
            # --------------------------------------

            messages.append({
                "role": "assistant",
                "content": (
                    assistant_message.content
                    or ""
                ),
                "tool_calls": [
                    {
                        "id": tool_call.id,
                        "type": "function",
                        "function": {
                            "name": (
                                tool_call
                                .function
                                .name
                            ),
                            "arguments": (
                                tool_call
                                .function
                                .arguments
                            )
                        }
                    }
                    for tool_call in tool_calls
                ]
            })

            # --------------------------------------
            # Execute tools
            # --------------------------------------

            for tool_call in tool_calls:

                tool_name = (
                    tool_call
                    .function
                    .name
                )

                raw_arguments = (
                    tool_call
                    .function
                    .arguments
                )

                try:
                    arguments = json.loads(
                        raw_arguments
                    )
                except json.JSONDecodeError:

                    print(
                        f"Invalid tool arguments "
                        f"for {tool_name}"
                    )

                    arguments = {}

                print(
                    f"NexaMind using tool: "
                    f"{tool_name}"
                )

                tool_result = (
                    execute_groq_tool(
                        tool_name,
                        arguments
                    )
                )

                print(
                    f"Tool result: "
                    f"{tool_result}"
                )

                messages.append({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "content": str(
                        tool_result
                    )
                })

            # --------------------------------------
            # Agent automatically continues
            # --------------------------------------
            #
            # The loop now sends the tool result
            # back to Groq.
            #
            # Groq can:
            #
            # 1. Give final answer
            # OR
            # 2. Request another tool
            #
            # --------------------------------------

        # ==========================================
        # SAFETY FALLBACK
        # ==========================================

        return (
            "I reached the maximum number of "
            "tool steps for this request."
        )

    except Exception as e:

        print(
            f"Groq Error: {e}"
        )

        if (
            "429" in str(e)
            or "rate_limit_exceeded" in str(e)
        ):

            return (
                "NexaMind is temporarily unavailable "
                "because the free AI usage limit "
                "has been reached. Please try again "
                "after some time."
            )

        return (
            "Sorry, I couldn't process "
            "your request right now."
        )
def stream_groq(chat_id, question, history):
    try:
        import json

        messages = []
        saved_memories = memory.get_memory(
            GLOBAL_MEMORY_KEY
        )

        if saved_memories:

            memory_text = "\n".join(
                f"- {fact}"
                for fact in saved_memories
            )

            messages.append({
                "role": "system",
                "content": (
                    "These are facts the user explicitly "
                    "asked NexaMind to remember. "
                    "Use them when relevant to the "
                    "user's question:\n"
                    f"{memory_text}"
                )
            })

        # ------------------------------------------
        # System instruction
        # ------------------------------------------

        messages.append({
            "role": "system",
            "content": (
                "You are NexaMind, a helpful AI assistant. "
                "Use browser search when the user asks for current, "
                "recent, latest, today's, live, real-time, news, "
                "or otherwise time-sensitive information. "
                "For stable general-knowledge questions, answer normally "
                "without unnecessary web search. "
                "Always use the calculator tool for arithmetic calculations. "
                "Do not calculate arithmetic mentally when the calculator "
                "tool is available. "
                "Use the available local tools when useful, especially "
                "calculator for arithmetic, "
                "get_current_datetime for date/time, "
                "and get_weather for weather questions. "
                "You may use tools in multiple steps when a task "
                "requires more than one tool call. "
                "After receiving a tool result, decide whether another "
                "tool is required before giving the final answer."
            )
        })

        # ------------------------------------------
        # Previous conversation
        # ------------------------------------------

        recent_history = history[-10:]

        for item in recent_history:

            role = item.get("role")
            content = item.get("content")

            if role in ["user", "assistant"] and content:

                messages.append({
                    "role": role,
                    "content": content
                })

        # ------------------------------------------
        # Current question
        # ------------------------------------------

        messages.append({
            "role": "user",
            "content": question
        })

        # ------------------------------------------
        # Available tools
        # ------------------------------------------

        available_tools = [
            {
                "type": "browser_search"
            },
            *GROQ_TOOLS
        ]

        # ------------------------------------------
        # Agentic tool loop
        # ------------------------------------------

        MAX_TOOL_ROUNDS = 2

        for round_number in range(MAX_TOOL_ROUNDS + 1):

            print(
                f"\nNexaMind streaming agent round: "
                f"{round_number + 1}"
            )

            # --------------------------------------
            # Groq streaming request
            # --------------------------------------

            stream = groq_client.chat.completions.create(
                model="openai/gpt-oss-20b",
                messages=messages,
                tools=available_tools,
                tool_choice="auto",
                reasoning_effort="low",
                max_completion_tokens=1024,
                stream=True
            )

            # --------------------------------------
            # Collect streamed response
            # --------------------------------------

            content_parts = []

            tool_calls = {}

            for chunk in stream:

                if not chunk.choices:
                    continue

                delta = chunk.choices[0].delta

                # ----------------------------------
                # Normal text
                # ----------------------------------

                if delta.content:

                    content_parts.append(
                        delta.content
                    )

                    yield delta.content

                # ----------------------------------
                # Tool calls
                # ----------------------------------

                if delta.tool_calls:

                    for tool_call in delta.tool_calls:

                        # Only process function-style
                        # local tool calls here.
                        #
                        # Browser search is handled
                        # separately by Groq.

                        if not getattr(
                            tool_call,
                            "function",
                            None
                        ):
                            continue

                        index = tool_call.index

                        if index not in tool_calls:

                            tool_calls[index] = {
                                "id": "",
                                "name": "",
                                "arguments": ""
                            }

                        if tool_call.id:

                            tool_calls[index]["id"] += (
                                tool_call.id
                            )

                        if tool_call.function.name:

                            tool_calls[index]["name"] += (
                                tool_call.function.name
                            )

                        if tool_call.function.arguments:

                            tool_calls[index]["arguments"] += (
                                tool_call.function.arguments
                            )

            # --------------------------------------
            # No local function tool call
            # --------------------------------------

            if not tool_calls:

                return

            # --------------------------------------
            # Build assistant tool-call message
            # --------------------------------------

            assistant_tool_calls = []

            for index in sorted(tool_calls):

                tool = tool_calls[index]

                assistant_tool_calls.append({

                    "id": tool["id"],

                    "type": "function",

                    "function": {
                        "name": tool["name"],
                        "arguments": tool["arguments"]
                    }

                })

            messages.append({

                "role": "assistant",

                "content": (
                    "".join(content_parts)
                    or None
                ),

                "tool_calls": assistant_tool_calls

            })

            # --------------------------------------
            # Execute tools
            # --------------------------------------

            for tool in assistant_tool_calls:

                tool_name = (
                    tool["function"]["name"]
                )

                raw_arguments = (
                    tool["function"]["arguments"]
                )

                try:

                    arguments = json.loads(
                        raw_arguments
                    )

                except json.JSONDecodeError:

                    print(
                        f"Invalid tool arguments "
                        f"for {tool_name}: "
                        f"{raw_arguments}"
                    )

                    arguments = {}

                print(
                    f"NexaMind using tool: "
                    f"{tool_name}"
                )

                tool_result = execute_groq_tool(
                    tool_name,
                    arguments
                )

                print(
                    f"Tool result: "
                    f"{tool_result}"
                )

                messages.append({

                    "role": "tool",

                    "tool_call_id": tool["id"],

                    "name": tool_name,

                    "content": str(
                        tool_result
                    )

                })

        # ------------------------------------------
        # Maximum tool rounds reached
        # ------------------------------------------

        yield (
            "\n\nI reached the maximum number of "
            "tool steps for this request."
        )

    except Exception as e:

        print(
            f"Groq Streaming Error: {e}"
        )

        if (
            "429" in str(e)
            or "rate_limit_exceeded" in str(e)
        ):

            yield (
                "NexaMind is temporarily unavailable because "
                "the free AI usage limit has been reached. "
                "Please try again after a few minutes."
            )

            return

        yield (
            "Sorry, I couldn't process your request right now."
        ) 



    
def ask_gemini(
    chat_id: str,
    question: str,
    history: list
):

    # --------------------------------------
    # Check for explicit memory request
    # --------------------------------------

    save_explicit_memory(
        chat_id,
        question
    )

    contents = []

    # --------------------------------------
    # NexaMind persistent memory
    # --------------------------------------
    saved_memories = memory.get_memory(
        GLOBAL_MEMORY_KEY
    )

    print(
        "\nNexaMind saved memories:"
    )

    if saved_memories:

        for fact in saved_memories:

            print(
                f"- {fact}"
            )

    else:

        print(
            "- No saved memories"
        )

    # --------------------------------------
    # Add memory context
    # --------------------------------------

    if saved_memories:

        memory_text = (
            "Here are facts previously saved "
            "for this chat.\n\n"
        )

        memory_text += "\n".join(
            f"- {fact}"
            for fact in saved_memories
        )

        contents.append(

            types.Content(

                role="user",

                parts=[

                    types.Part.from_text(
                        text=memory_text
                    )

                ]
            )
        )

    # --------------------------------------
    # Previous conversation
    # --------------------------------------

    for item in history:

        role = item.get(
            "role",
            "user"
        )

        content = item.get(
            "content",
            ""
        )

        if not content:
            continue

        if role == "assistant":

            gemini_role = "model"

        else:

            gemini_role = "user"

        contents.append(

            types.Content(

                role=gemini_role,

                parts=[

                    types.Part.from_text(
                        text=content
                    )

                ]
            )
        )

    # --------------------------------------
    # Current question
    # --------------------------------------

    contents.append(

        types.Content(

            role="user",

            parts=[

                types.Part.from_text(
                    text=question
                )

            ]
        )
    )

    # --------------------------------------
    # NexaMind tools
    # --------------------------------------

    tools = [

        calculator,

        get_current_datetime,

        get_weather,

    ]

    print(
        "\nNexaMind tools enabled:"
    )

    print(
        "- calculator"
    )

    print(
        "- get_current_datetime"
    )

    print(
        "- get_weather"
    )

    # --------------------------------------
    # Gemini + automatic tool calling
    # --------------------------------------

    response = client.models.generate_content(

        model=MODEL_NAME,

        contents=contents,

        config=types.GenerateContentConfig(

            tools=tools

        )
    )

    # --------------------------------------
    # Final answer
    # --------------------------------------

    if not response.text:

        return (
            "I could not generate "
            "a response."
        )

    return response.text.strip()
# ==========================================
# STREAM GEMINI RESPONSE
# ==========================================
def stream_gemini(
    chat_id: str,
    question: str,
    history: list
):
    save_explicit_memory(
        chat_id,
        question
    )

    contents = []

    saved_memories = memory.get_memory(
        GLOBAL_MEMORY_KEY
    )

    if saved_memories:
        memory_text = (
            "Here are facts previously saved "
            "for this chat.\n\n"
        )
        memory_text += "\n".join(
            f"- {fact}"
            for fact in saved_memories
        )
        contents.append(
            types.Content(
                role="user",
                parts=[
                    types.Part.from_text(
                        text=memory_text
                    )
                ]
            )
        )

    for item in history:
        role = item.get(
            "role",
            "user"
        )
        content = item.get(
            "content",
            ""
        )
        if not content:
            continue

        gemini_role = (
            "model"
            if role == "assistant"
            else "user"
        )
        contents.append(
            types.Content(
                role=gemini_role,
                parts=[
                    types.Part.from_text(
                        text=content
                    )
                ]
            )
        )

    contents.append(
        types.Content(
            role="user",
            parts=[
                types.Part.from_text(
                    text=question
                )
            ]
        )
    )

    tools = [
        calculator,
        get_current_datetime,
        get_weather,
    ]

    chat = client.chats.create(
        model=MODEL_NAME,
        history=contents[:-1],
        config=types.GenerateContentConfig(
            tools=tools
        )
    )

    response = chat.send_message(question)

    if response.text:
        yield response.text
# ==========================================
# IMAGE ANALYSIS
# ==========================================

def analyze_uploaded_image(
    chat_id: str,
    question: str
):

    images = (
        attachment_store
        .get_image_attachments(
            chat_id
        )
    )


    if not images:

        return None


    # --------------------------------------
    # Use latest uploaded image
    # --------------------------------------

    image = images[-1]


    image_data = image[
        "data"
    ]


    content_type = image[
        "content_type"
    ]


    prompt = f"""
You are an AI image analysis assistant.

Analyze the uploaded image carefully.

User question:

{question}

Instructions:

1. Describe only what can be understood
   from the image.
2. If there is visible text, read it accurately.
3. If there is a diagram, explain it clearly.
4. If there is code or an error screenshot,
   explain the visible content.
5. Do not invent information.
6. If something cannot be read clearly,
   say so.
7. Give a simple and useful answer.
"""


    # --------------------------------------
    # Convert image to data URL
    # --------------------------------------

    import base64

    image_base64 = base64.b64encode(
        image_data
    ).decode("utf-8")


    image_url = (
        f"data:{content_type};base64,"
        f"{image_base64}"
    )


    # --------------------------------------
    # Send image to Groq Vision
    # --------------------------------------

    print(
        "\nSending image context to Groq..."
    )

    try:
        response = groq_client.chat.completions.create(
            model="qwen/qwen3.8-27b",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": prompt
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": image_url
                            }
                        }
                    ]
                }
            ],
            temperature=0.2,
            max_tokens=1024
        )
        answer = response.choices[0].message.content
    except Exception as e:
        print(
            "IMAGE GROQ ERROR:",
            repr(e)
        )
        return (
            "The image AI service is temporarily "
            "unavailable. Please try again later."
        )

    if not answer:
        return (
            "I could not understand "
            "the uploaded image."
        )

    return (
        answer.strip()
        + "\n\n"
        + "Source Image:\n"
        + f"- {image['filename']}"
    )
# ==========================================
# ROOT
# ==========================================

@app.get("/")
def root():

    return {

        "message":
            "Mini AI Agent Backend is running!",

        "status":
            "running"
    }


# ==========================================
# ATTACHMENT STATUS
# ==========================================

@app.get(
    "/attachment-status/{chat_id}"
)
def attachment_status(
    chat_id: str
):

    return (
        attachment_store
        .get_attachment_info(
            chat_id
        )
    )


# ==========================================
# ==========================================
# UPLOAD ATTACHMENT
# ==========================================

@app.post(
    "/upload-attachment"
)
async def upload_attachment(

    chat_id: str = Form(...),

    file: UploadFile = File(...)
):

    if not chat_id.strip():

        raise HTTPException(

            status_code=400,

            detail="chat_id is required."
        )


    filename = (
        file.filename
        or "uploaded_file"
    )


    content_type = (
        file.content_type
        or ""
    )


    data = await file.read()


    if not data:

        raise HTTPException(

            status_code=400,

            detail="Uploaded file is empty."
        )


    # ======================================
    # PDF
    # ======================================

    if (

        content_type
        == "application/pdf"

        or filename.lower().endswith(
            ".pdf"
        )
    ):

        print(
            f"\nPDF uploaded "
            f"for chat: {chat_id}"
        )


        # ----------------------------------
        # Read PDF pages directly from memory
        # ----------------------------------

        pages = extract_pdf_pages(
            data
        )


        if not pages:

            raise HTTPException(

                status_code=400,

                detail=(
                    "Could not extract "
                    "text from PDF."
                )
            )


        # ----------------------------------
        # Combine page text
        #
        # This keeps the complete text
        # available for compatibility.
        # ----------------------------------

        text = "\n\n".join(

            page["text"]

            for page in pages

            if page.get("text")
        )


        if not text.strip():

            raise HTTPException(

                status_code=400,

                detail=(
                    "Could not extract "
                    "text from PDF."
                )
            )


        print(
            f"PDF pages with text: "
            f"{len(pages)}"
        )


        print(
            f"Extracted characters: "
            f"{len(text)}"
        )


        # ----------------------------------
        # Store PDF bytes only in memory
        # ----------------------------------

        attachment_store.store_attachment(

            chat_id,

            filename,

            "application/pdf",

            data
        )


        # ----------------------------------
        # Build chat-specific RAG index
        #
        # IMPORTANT:
        # Pass page information also.
        # ----------------------------------

        indexed = (
            document_search
            .load_document(

                chat_id,

                filename,

                text,

                pages=pages
            )
        )


        if not indexed:

            attachment_store.remove_attachment(

                chat_id,

                filename
            )


            raise HTTPException(

                status_code=400,

                detail=(
                    "Could not create "
                    "PDF search index."
                )
            )


        return {

            "message":
                "PDF uploaded and processed successfully.",

            "filename":
                filename,

            "characters":
                len(text),

            "pages":
                len(pages),

            "stored_on_disk":
                False,

            "temporary_memory_only":
                True,

            "chat_id":
                chat_id
        }


    # ======================================
    # IMAGE
    # ======================================

    if content_type.startswith(
        "image/"
    ):

        print(
            f"\nImage uploaded "
            f"for chat: {chat_id}"
        )


        attachment_store.store_attachment(

            chat_id,

            filename,

            content_type,

            data
        )


        return {

            "message":
                "Attachment uploaded successfully.",

            "filename":
                filename,

            "content_type":
                content_type,

            "size_bytes":
                len(data),

            "stored_on_disk":
                False,

            "temporary_memory_only":
                True,

            "chat_id":
                chat_id
        }


    # ======================================
    # UNSUPPORTED FILE
    # ======================================

    raise HTTPException(

        status_code=400,

        detail=(
            "Only PDF and image "
            "files are supported."
        )
    )

# ==========================================
# STREAMING CHAT
# ==========================================

def stream_chat_response(
    request: ChatRequest
):

    chat_id = request.chat_id.strip()

    question = request.message.strip()

    if not chat_id:
        yield "Error: chat_id is required."
        return

    if not question:
        yield "Error: Message cannot be empty."
        return
        # ======================================
    # EXPLICIT MEMORY REQUEST
    # ======================================

    save_explicit_memory(
        chat_id,
        question
    )

    # ======================================
    # IMAGE
    # ======================================

    if (
        attachment_store.has_image(chat_id)
        and looks_like_image_question(question)
    ):

        answer = analyze_uploaded_image(
            chat_id,
            question
        )

        if answer:
            yield answer
            return

    # ======================================
    # PDF
    # ======================================

    if (
        document_search.has_document(chat_id)
        and looks_like_document_question(question)
    ):

        answer = ask_document(
            chat_id,
            question
        )

        if answer:
            yield answer
            return

    # ======================================
    # GENERAL GEMINI STREAM
    # ======================================

    detected_tool = detect_local_tool(question)

    if detected_tool:
        print(
            f"NexaMind smart routing → {detected_tool['tool']}"
        )

        tool_result = execute_groq_tool(
            detected_tool["tool"],
            detected_tool["arguments"]
        )

        yield str(tool_result)
        return

    # ======================================
    # NO LOCAL TOOL → GROQ STREAMING
    # ======================================

    for chunk in stream_groq(
        chat_id,
        question,
        request.history
    ):
        yield chunk


@app.post(
    "/chat/stream"
)
def chat_stream(
    request: ChatRequest
):

    return StreamingResponse(

        stream_chat_response(
            request
        ),

        media_type="text/plain; charset=utf-8",

        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )


# ==========================================
# CHAT
# ==========================================

@app.post("/chat")
def chat(request: ChatRequest):

    chat_id = request.chat_id.strip()
    question = request.message.strip()

    if not chat_id:
        raise HTTPException(
            status_code=400,
            detail="chat_id is required."
        )

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    print("\n==============================")
    print(f"CHAT ID: {chat_id}")
    print(f"QUESTION: {question}")
    print("==============================")

    # ======================================
    # SIMPLE CONVERSATION
    # ======================================

    if is_simple_conversation(question):
        answer = ask_gemini(
            chat_id,
            question,
            request.history
        )
        return {
            "answer": answer,
            "source": "gemini",
            "chat_id": chat_id
        }

    # ======================================
    # IMAGE
    # ======================================

    if (
        attachment_store.has_image(chat_id)
        and looks_like_image_question(question)
    ):
        answer = analyze_uploaded_image(
            chat_id,
            question
        )

        if answer:
            return {
                "answer": answer,
                "source": "image",
                "chat_id": chat_id
            }

    # ======================================
    # PDF
    # ======================================

    if (
        document_search.has_document(chat_id)
        and looks_like_document_question(question)
    ):
        answer = ask_document(
            chat_id,
            question
        )

        if answer:
            return {
                "answer": answer,
                "source": "pdf",
                "chat_id": chat_id
            }

    # ======================================
    # GENERAL CHAT
    # ======================================

    detected_tool = detect_local_tool(question)

    if detected_tool:
        print(
            f"NexaMind smart routing → {detected_tool['tool']}"
        )

        tool_result = execute_groq_tool(
            detected_tool["tool"],
            detected_tool["arguments"]
        )

        answer = str(tool_result)

        return {
            "answer": answer,
            "source": "local-tool",
            "chat_id": chat_id
        }

    # --------------------------------------
    # No local tool → Groq
    # --------------------------------------

    answer = ask_groq(
        chat_id,
        question,
        request.history
    )

    return {
        "answer": answer,
        "source": "groq",
        "chat_id": chat_id
    }


# ==========================================
# CLEAR CHAT
# ==========================================

@app.delete(
    "/chat/{chat_id}"
)
def delete_chat(
    chat_id: str
):

    # --------------------------------------
    # Remove attachments
    # --------------------------------------

    attachment_store.clear_attachment(
        chat_id
    )

    # --------------------------------------
    # Remove PDF RAG index
    # --------------------------------------

    document_search.clear_document(
        chat_id
    )

    # --------------------------------------
    # Remove persistent memory
    # --------------------------------------

    

    return {

        "message":
            "Chat data cleared successfully.",

        "chat_id":
            chat_id
    }
