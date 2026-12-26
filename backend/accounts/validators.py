import re


NEPAL_MOBILE_PHONE_PATTERN = re.compile(r"(?:\+977)?9[6-8]\d{8}")


def normalize_nepal_mobile_phone(value):
    phone = re.sub(r"[\s()-]", "", value)
    if phone.startswith("977"):
        phone = f"+{phone}"
    elif not phone.startswith("+"):
        phone = f"+977{phone}"

    if not NEPAL_MOBILE_PHONE_PATTERN.fullmatch(phone):
        raise ValueError("Enter a valid Nepal mobile number, e.g. 98XXXXXXXX.")
    return phone if phone.startswith("+977") else f"+977{phone}"
