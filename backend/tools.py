from datetime import datetime
import requests
from bs4 import BeautifulSoup


# ===============================
# Calculator
# ===============================

def calculator(
    a: float,
    b: float,
    operation: str
) -> float | str:
    """
    Performs a basic arithmetic operation.

    Args:
        a: First number.
        b: Second number.
        operation: Operation to perform.
            Use add, subtract, multiply, or divide.
    """

    if operation == "add":
        return a + b

    elif operation == "subtract":
        return a - b

    elif operation == "multiply":
        return a * b

    elif operation == "divide":

        if b == 0:
            return "Cannot divide by zero"

        return a / b

    else:
        return "Invalid operation"
# ===============================
# Current Date & Time
# ===============================

def get_current_datetime():

    return datetime.now().strftime(
        "%Y-%m-%d %H:%M:%S"
    )


# ===============================
# Weather
# ===============================

def get_weather(city: str) -> str:

    try:

        url = f"https://wttr.in/{city}?format=j1"

        response = requests.get(
            url,
            timeout=10
        )

        if response.status_code != 200:

            return (
                "Sorry, weather information "
                "is not available right now."
            )

        data = response.json()

        current = data[
            "current_condition"
        ][0]

        temperature = current["temp_C"]

        description = current[
            "weatherDesc"
        ][0]["value"]

        return (
            f"Weather in {city}: "
            f"{temperature}°C, "
            f"{description}"
        )

    except Exception as e:

        print(
            "WEATHER ERROR:",
            repr(e)
        )

        return (
            "Sorry, I could not get the "
            "weather information."
        )


# ===============================
# Web Search
# ===============================

def web_search(query: str) -> str:
    try:

        search_url = (
            "https://search.bus-hit.me/search"
        )

        response = requests.get(
            search_url,
            params={
                "q": query,
                "format": "json",
                "language": "en",
                "pageno": 1
            },
            headers={
                "User-Agent": (
                    "Mozilla/5.0 "
                    "(Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 "
                    "(KHTML, like Gecko) "
                    "Chrome/120.0.0.0 "
                    "Safari/537.36"
                )
            },
            timeout=15
        )

        print(
            "WEB SEARCH STATUS:",
            response.status_code
        )

        print(
            "WEB SEARCH RESPONSE LENGTH:",
            len(response.text)
        )

        if response.status_code != 200:
            return (
                "Web search failed. "
                f"Status code: {response.status_code}"
            )

        data = response.json()

        search_results = data.get(
            "results",
            []
        )

        print(
            "WEB SEARCH RESULTS FOUND:",
            len(search_results)
        )

        if not search_results:
            return (
                "No web search results found."
            )

        formatted_results = []

        for result in search_results[:5]:

            title = result.get(
                "title",
                "No title"
            )

            url = result.get(
                "url",
                ""
            )

            content = result.get(
                "content",
                "No summary available."
            )

            formatted_results.append(
                f"Title: {title}\n"
                f"Summary: {content}\n"
                f"Link: {url}"
            )

        return "\n\n".join(
            formatted_results
        )

    except Exception as e:

        print(
            "WEB SEARCH ERROR:",
            repr(e)
        )

        return (
            "Web search error: "
            + str(e)
        )