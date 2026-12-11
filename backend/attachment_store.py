# ==========================================
# Chat-based Temporary Attachment Store
# ==========================================

# Structure:
#
# {
#     "chat_id_1": [
#         {
#             "filename": "...",
#             "content_type": "...",
#             "data": b"..."
#         }
#     ],
#
#     "chat_id_2": [...]
# }
#
# Files are stored ONLY in memory.
# Nothing is saved to disk.


attachments_by_chat = {}


def _get_chat_attachments(chat_id):

    if chat_id not in attachments_by_chat:

        attachments_by_chat[chat_id] = []

    return attachments_by_chat[chat_id]


def store_attachment(
    chat_id,
    filename,
    content_type,
    data
):

    attachments = _get_chat_attachments(
        chat_id
    )

    # Replace same filename
    attachments[:] = [
        attachment
        for attachment in attachments
        if attachment["filename"] != filename
    ]

    attachments.append({

        "filename": filename,

        "content_type": content_type,

        "data": data
    })

    print(
        f"Attachment stored in chat "
        f"{chat_id}: {filename}"
    )


def get_attachments(chat_id):

    return _get_chat_attachments(
        chat_id
    )


def get_pdf_attachment(chat_id):

    attachments = get_attachments(
        chat_id
    )

    for attachment in attachments:

        if (
            attachment["content_type"]
            == "application/pdf"
        ):

            return attachment

    return None


def get_image_attachments(chat_id):

    attachments = get_attachments(
        chat_id
    )

    return [

        attachment

        for attachment in attachments

        if attachment[
            "content_type"
        ].startswith("image/")
    ]


def has_attachment(chat_id):

    return len(
        get_attachments(chat_id)
    ) > 0


def has_pdf(chat_id):

    return (
        get_pdf_attachment(chat_id)
        is not None
    )


def has_image(chat_id):

    return len(
        get_image_attachments(chat_id)
    ) > 0


def clear_attachment(chat_id):

    if chat_id in attachments_by_chat:

        del attachments_by_chat[
            chat_id
        ]

    print(
        f"All attachments removed "
        f"from chat {chat_id}."
    )


def remove_attachment(
    chat_id,
    filename
):

    attachments = get_attachments(
        chat_id
    )

    attachments[:] = [

        attachment

        for attachment in attachments

        if attachment[
            "filename"
        ] != filename
    ]

    print(
        f"Attachment removed from "
        f"chat {chat_id}: {filename}"
    )


def get_attachment_info(chat_id):

    attachments = get_attachments(
        chat_id
    )

    if not attachments:

        return {

            "uploaded": False,

            "count": 0,

            "attachments": []
        }


    attachment_list = []


    for attachment in attachments:

        attachment_list.append({

            "filename":
                attachment["filename"],

            "content_type":
                attachment["content_type"],

            "size_bytes":
                len(
                    attachment["data"]
                )
        })


    return {

        "uploaded": True,

        "count":
            len(attachment_list),

        "attachments":
            attachment_list
    }