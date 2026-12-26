import re

import nepali_datetime


def bikram_sambat_to_ad(value):
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError("Enter a BS date in YYYY-MM-DD format.")

    try:
        year, month, day = (int(part) for part in value.split("-"))
        return nepali_datetime.date(year, month, day).to_datetime_date()
    except (OverflowError, TypeError, ValueError) as exc:
        raise ValueError("Enter a valid Bikram Sambat date.") from exc


def ad_to_bikram_sambat(value):
    try:
        bs_date = nepali_datetime.date.from_datetime_date(value)
    except ValueError:
        return None
    return f"{bs_date.year:04d}-{bs_date.month:02d}-{bs_date.day:02d}"
