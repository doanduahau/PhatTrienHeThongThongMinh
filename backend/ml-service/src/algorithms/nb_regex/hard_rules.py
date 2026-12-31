"""Tang 1: boc tach cac rang buoc cung (hard constraints) bang regex."""

from __future__ import annotations

import re
from typing import Any

from .text_utils import fold_vietnamese

# ---------------------------------------------------------------------------
# Chuan hoa so / tien te
# ---------------------------------------------------------------------------
_NUM = r"\d+(?:\.\d+)?"
_PRICE_UNIT_FACTORS = {
    "trieu": 1_000_000,
    "tr": 1_000_000,
    "cu": 1_000_000,
    "k": 1_000,
    "nghin": 1_000,
    "ngan": 1_000,
    "canh": 1_000,
    "xi": 100_000,
    "vnd": 1,
    "dong": 1,
    "d": 1,
}
_PRICE_UNITS = "trieu|tr|cu|k|nghin|ngan|canh|xi|vnd|dong|d"
_AMOUNT_RE = re.compile(rf"(?P<num>{_NUM})\s*(?P<unit>{_PRICE_UNITS})\b")

_WEIGHT_RE = re.compile(rf"(?P<num>{_NUM})\s*(?P<unit>kg|gram|gam|gr|g)\b")
_WEIGHT_FACTORS = {"kg": 1000.0, "gram": 1.0, "gam": 1.0, "gr": 1.0, "g": 1.0}

_HZ_RE = re.compile(rf"(?P<num>{_NUM})\s*(?P<kilo>k)?\s*(?:hz|hertz)\b")
_POLLING_WORD_RE = re.compile(
    r"(?:polling|tan so quet|do tre|rate)\D{0,10}(?P<num>\d{3,5})"
)

# ---------------------------------------------------------------------------
# Tu khoa quan he (da bo dau)
# ---------------------------------------------------------------------------
_MAX_PREFIX_RE = re.compile(
    r"(?<!\w)(?:duoi|nho hon|nhe hon|be hon|re hon|khong qua|toi da|it hon|"
    r"chua toi)\s*(?:khoang|tam)?\s*$"
)
_MIN_PREFIX_RE = re.compile(
    r"(?<!\w)(?:tren|lon hon|to hon|it nhat|toi thieu|hon|tu)"
    r"\s*(?:khoang|tam)?\s*$"
)
_AROUND_PREFIX_RE = re.compile(
    r"(?<!\w)(?:tam|khoang|co|chung|xap xi|quanh|loanh quanh)"
    r"\s*(?:khoang|tam)?\s*$"
)
_MAX_SUFFIX_RE = re.compile(r"^\s*(?:do lai|tro xuong|tro lai)\b")
_MIN_SUFFIX_RE = re.compile(r"^\s*(?:tro len|tro di)\b")

_RANGE_CONNECTORS = {
    "den",
    "toi",
    "-",
    "–",
    "—",
    "~",
    "->",
    "hoac",
    "va",
}

# ---------------------------------------------------------------------------
# Danh muc
# ---------------------------------------------------------------------------
# Thu tu uu tien: ban phim truoc ban (de "ban phim" khong bi nham la "ban")
_CATEGORY_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    (
        "ban_phim",
        re.compile(
            r"\bban phim\b|\bkeyboard\b|\bkeycap\b|\bphim co\b|\bnumpad\b|"
            r"\bswitch\b|\bhotswap\b"
        ),
    ),
    (
        "tai_nghe",
        re.compile(
            r"\btai nghe\b|\bheadphone\b|\bheadset\b|\bearphone\b|\biem\b|"
            r"in[\s-]?ear|on[\s-]?ear"
        ),
    ),
    (
        "chuot",
        re.compile(r"\bchuot\b|\bmouse\b|chuot gaming|chuot khong day"),
    ),
    (
        "ghe",
        re.compile(r"\bghe\b|\bchair\b|ghe cong thai hoc|ghe gaming"),
    ),
    (
        "arm",
        re.compile(
            r"\barm\b|tay treo|gia do man hinh|ke man hinh|mount man hinh"
        ),
    ),
    (
        "ban",
        re.compile(r"\bban\b(?!\s*(?:phim|fps|sung|game))|\bdesk\b|ban nang ha|standing desk"),
    ),
    (
        "lot_chuot",
        re.compile(r"lot chuot|\bpad\b|mouse\s*pad|ban di chuot"),
    ),
    (
        "soundcard",
        re.compile(r"sound\s*card|\bdac\b|\bamp\b"),
    ),
    (
        "phu_kien",
        re.compile(r"ke tay|ke chan|gia treo tai nghe|phu kien"),
    ),
]

# ---------------------------------------------------------------------------
# Thuong hieu (Brand)
# ---------------------------------------------------------------------------
_BRAND_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("Logitech", re.compile(r"\blogitech\b|\blogi\b|\bg\s*pro\b|\bg502\b|\bg304\b|\bmx\s*master\b")),
    ("Razer", re.compile(r"\brazer\b|\bviper\b|\bdeathadder\b|\bbasilisk\b|\borochi\b|\bblackwidow\b|\bhuntsman\b")),
    ("Pulsar", re.compile(r"\bpulsar\b")),
    ("Lamzu", re.compile(r"\blamzu\b|\batlantis\b|\bthorn\b|\bmaya\b")),
    ("Zowie", re.compile(r"\bzowie\b|\bbenq\b")),
    ("Attack Shark", re.compile(r"attack\s*shark")),
    ("Zaopin", re.compile(r"\bzaopin\b")),
    ("Ajazz", re.compile(r"\bajazz\b")),
    ("Akko", re.compile(r"\bakko\b|\bmonsgeek\b")),
    ("Keychron", re.compile(r"\bkeychron\b")),
    ("Wooting", re.compile(r"\bwooting\b")),
    ("Aula", re.compile(r"\baula\b|\bf75\b")),
    ("Xinmeng", re.compile(r"\bxinmeng\b")),
    ("HyperX", re.compile(r"\bhyperx\b|\bcloud\s*(?:ii|2|3|iii|alpha|stinger)\b")),
    ("Sony", re.compile(r"\bsony\b|\bwh-1000\b|\binzone\b")),
    ("SteelSeries", re.compile(r"steel\s*series|\barctis\b|\bapex\b|\brival\b|\baerox\b")),
    ("Corsair", re.compile(r"\bcorsair\b")),
    ("ASUS", re.compile(r"\basus\b|\brog\b|\btuf\b")),
    ("Cooler Master", re.compile(r"cooler\s*master|\bmm71\d\b|\bmm720\b")),
    ("DareU", re.compile(r"\bdareu\b")),
    ("Fantech", re.compile(r"\bfantech\b")),
    ("Filco", re.compile(r"\bfilco\b|\bmajestouch\b")),
    ("Leopold", re.compile(r"\bleopold\b")),
    ("NuPhy", re.compile(r"\bnuphy\b")),
    ("Royal Kludge", re.compile(r"royal\s*kludge|\brk\d+\b|\brk\b")),
    ("DrunkDeer", re.compile(r"drunk\s*deer")),
    ("VXE", re.compile(r"\bvxe\b|\bvgn\b|\bmchose\b|\batk\b")),
    ("Kysona", re.compile(r"\bkysona\b")),
    ("Darmoshark", re.compile(r"\bdarmoshark\b")),
    ("Endgame Gear", re.compile(r"endgame\s*gear|\bop1\b|\bxm2\b")),
    ("Ninjutso", re.compile(r"\bninjutso\b|\bsora\b")),
    ("WLmouse", re.compile(r"wl\s*mouse|\bbeast\s*x\b")),
    ("Finalmouse", re.compile(r"final\s*mouse|\bultralightx\b")),
    ("Artisan", re.compile(r"\bartisan\b|\bzero\b|\bhien\b|\bhayate\b")),
    ("Xraypad", re.compile(r"x[\s-]?ray\s*pad|\baqua\s*control\b")),
    ("Tangzu", re.compile(r"\btangzu\b|\bwan[\s']*er\b")),
    ("Moondrop", re.compile(r"\bmoondrop\b")),
    ("Truthear", re.compile(r"\btruthear\b")),
    ("7Hz", re.compile(r"\b7hz\b")),
    ("KZ", re.compile(r"\bkz\b")),
    ("Sennheiser", re.compile(r"sennheiser|\bepos\b")),
    ("Audio-Technica", re.compile(r"audio[\s-]?technica")),
    ("Beyerdynamic", re.compile(r"beyerdynamic|\bdt\s*\d+\b")),
    ("Herman Miller", re.compile(r"herman\s*miller|\baeron\b")),
    ("Sihoo", re.compile(r"\bsihoo\b")),
    ("Epione", re.compile(r"\bepione\b")),
    ("HyperWork", re.compile(r"hyper\s*work")),
    ("North Bayou", re.compile(r"north\s*bayou|\bnb\s*f80\b|\bnb\s*f160\b")),
]

# ---------------------------------------------------------------------------
# Ket noi
# ---------------------------------------------------------------------------
_CONNECTIVITY_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("wireless", re.compile(r"khong day|wireless|2\.4\s*g(hz)?|receiver|dongle")),
    ("bluetooth", re.compile(r"bluetooth|\bbt\b")),
    ("type-c", re.compile(r"type[\s-]?c|usb[\s-]?c")),
    ("wired", re.compile(r"co day|cam day|\bwired\b|usb(?![\s-]?c)")),
    ("multi", re.compile(r"da ket noi|3\s*(?:mode|che do|cach ket noi)|tri[\s-]?mode")),
]


# ---------------------------------------------------------------------------
# Ham phu
# ---------------------------------------------------------------------------
def _expand_shorthand(match: re.Match[str]) -> str:
    """'1tr5' -> '1.5 trieu', '2k5' -> '2.5 k'."""
    num, unit, digit = match.group(1), match.group(2), match.group(3)
    canonical = "trieu" if unit in {"trieu", "tr"} else unit
    return f"{num}.{digit} {canonical}"


def _expand_half(match: re.Match[str]) -> str:
    """'1tr ruoi' -> '1.5 trieu'."""
    num, unit = match.group(1), match.group(2)
    canonical = "trieu" if unit in {"trieu", "tr"} else unit
    return f"{float(num) + 0.5} {canonical}"


# Chỉ đổi chữ thành số ngay trước đơn vị tiền, giữ nguyên tên hàng và thông số.
_DIGITS = {
    "mot": 1, "hai": 2, "ba": 3, "bon": 4, "tu": 4, "nam": 5,
    "lam": 5, "sau": 6, "bay": 7, "tam": 8, "chin": 9,
}
_DIGIT = "|".join(_DIGITS)
_WORD_AMOUNT = re.compile(
    rf"\b(?:(?P<hundreds>{_DIGIT}) tram (?:le |linh )?)?"
    rf"(?:(?:(?P<tens>{_DIGIT}) )?muoi )?(?:(?P<ones>{_DIGIT}) )?"
    r"(?P<unit>trieu|nghin|ngan)\b"
)


def _number_words(match: re.Match[str]) -> str:
    hundreds, tens, ones, unit = match.groups()
    value = 100 * _DIGITS.get(hundreds, 0) + _DIGITS.get(ones, 0)
    if "muoi " in match.group():
        value += 10 * _DIGITS.get(tens, 1)
    return f"{value} {unit}" if value else match.group()


def _normalize_money_text(text: str) -> str:
    # Giữ nghĩa của "từ mười" và "tầm mười" trước khi bỏ dấu (tư, tám).
    text = re.sub(r"\btừ (?=mười\b)", "tối thiểu ", text, flags=re.IGNORECASE)
    text = re.sub(r"\btầm (?=mười\b)", "khoảng ", text, flags=re.IGNORECASE)
    t = _WORD_AMOUNT.sub(_number_words, fold_vietnamese(text))
    # Một triệu năm trăm nghìn là một giá duy nhất. Giữ 4k/8k cho tần số.
    t = re.sub(
        r"\b(\d+)\s*(?:trieu|tr|cu)\s*(\d{2,3})\s*(?:nghin|ngan|k)\b",
        lambda m: f"{int(m[1]) * 1000000 + int(m[2]) * 1000} dong",
        t,
    )

    # '1,5' -> '1.5' (dau phay thap phan)
    t = re.sub(r"(?<=\d),(?=\d{1,2}(?!\d))", ".", t)

    # '1.000.000' -> '1000000' (dau cham phan cach nghin)
    previous = None
    while previous != t:
        previous = t
        t = re.sub(r"(?<=\d)\.(?=\d{3}(?!\d))", "", t)

    t = re.sub(r"\b(\d+)\s*(trieu|tr|cu|k)\s*(\d)\b", _expand_shorthand, t)
    t = re.sub(
        r"\b(\d+(?:\.\d+)?)\s*(trieu|tr|cu|k)\s*ruoi\b", _expand_half, t
    )
    return t


def _relation(prefix: str, suffix: str) -> str | None:
    """Tra ve 'max' / 'min' / 'around' dua tren tu khoa sat so tien."""
    if _MAX_PREFIX_RE.search(prefix) or _MAX_SUFFIX_RE.search(suffix):
        return "max"
    if _MIN_PREFIX_RE.search(prefix) or _MIN_SUFFIX_RE.search(suffix):
        return "min"
    if _AROUND_PREFIX_RE.search(prefix):
        return "around"
    return None


def _price_of(match: re.Match[str]) -> int:
    value = float(match.group("num")) * _PRICE_UNIT_FACTORS[match.group("unit")]
    return int(round(value))


def _find_price_range(
    text: str, matches: list[re.Match[str]]
) -> tuple[int, int, set[int]] | None:
    for i in range(len(matches) - 1):
        gap = text[matches[i].end() : matches[i + 1].start()].strip(" ,.;:")
        if gap in _RANGE_CONNECTORS:
            low, high = sorted((_price_of(matches[i]), _price_of(matches[i + 1])))
            return low, high, {i, i + 1}
    return None


def _detect_categories(text: str) -> list[str]:
    # Xét cả cụm để "bàn di chuột" không đồng thời chọn bàn và chuột.
    # Các danh mục khác được nêu riêng trong cùng truy vấn vẫn được giữ.
    text = re.sub(r"\b(?:lot chuot|ban di chuot|mouse\s*pad)\b", "mousepad", text)
    text = re.sub(r"\bgia treo tai nghe\b", "phu kien", text)
    return [name for name, pattern in _CATEGORY_PATTERNS if pattern.search(text)]


def _detect_brands(text: str) -> list[str]:
    return [brand for brand, pattern in _BRAND_PATTERNS if pattern.search(text)]


# ---------------------------------------------------------------------------
# API chinh
# ---------------------------------------------------------------------------
def extract_hard_constraints(text: str) -> dict[str, Any]:
    """Boc tach rang buoc cung tu cau chat.

    Tra ve dict luon co du cac key (gia tri None/False neu khong tim thay)
    de phia goi khong phai xu ly KeyError.
    """
    folded = fold_vietnamese(text)
    money_text = _normalize_money_text(text)
    categories = _detect_categories(folded)
    if "chuot" in categories and "ban_phim" in categories and not re.search(r"ban phim|keyboard", folded):
        categories.remove("ban_phim")
    brands = _detect_brands(folded)
    polling_context = bool(
        re.search(r"\b(?:polling|hz|tan so quet|do tre|rate)\b", folded)
    ) or "chuot" in categories

    result: dict[str, Any] = {
        "min_price": None,
        "max_price": None,
        "max_weight_g": None,
        "min_weight_g": None,
        "polling_rate_hz": None,
        "connectivity": [],
        "hotswap": None,
        "mac_support": None,
        "has_mic": None,
        "noise_cancelling": None,
        "silent": None,
        "layout": None,
        "rapid_trigger": None,
        "hand_orientation": None,
        "switch_type": None,
        "switch": None,
        "headphone_type": None,
        "category": categories[0] if categories else None,
        "categories": categories,
        "brand": brands[0] if brands else None,
        "brands": brands,
        "keyword": None,
    }

    # ---------------- Gia ----------------
    amount_matches: list[re.Match[str]] = []
    for match in _AMOUNT_RE.finditer(money_text):
        value = _price_of(match)
        # "4k"/"8k" (va 1k/2k khi noi ve chuot) la polling rate, khong phai gia
        if match.group("unit") == "k" and value <= 8000:
            if value >= 4000 or polling_context:
                continue
        amount_matches.append(match)

    if amount_matches:
        price_range = _find_price_range(money_text, amount_matches)
        if price_range:
            result["min_price"], result["max_price"], _ = price_range
        else:
            max_values: list[int] = []
            min_values: list[int] = []
            around_values: list[int] = []
            bare_values: list[int] = []
            for match in amount_matches:
                prefix = money_text[max(0, match.start() - 30) : match.start()]
                suffix = money_text[match.end() : match.end() + 18]
                relation = _relation(prefix, suffix)
                value = _price_of(match)
                if relation == "max":
                    max_values.append(value)
                elif relation == "min":
                    min_values.append(value)
                elif relation == "around":
                    around_values.append(value)
                else:
                    bare_values.append(value)

            if min_values:
                result["min_price"] = max(min_values)
            if max_values:
                result["max_price"] = min(max_values)
            if around_values:
                around = around_values[-1]
                result["min_price"] = int(round(around * 0.9, -3))
                result["max_price"] = int(round(around * 1.1, -3))
            if (
                bare_values
                and result["min_price"] is None
                and result["max_price"] is None
            ):
                result["max_price"] = max(bare_values)
    # ---------------- Can nang ----------------
    weight_matches = list(_WEIGHT_RE.finditer(money_text))
    if weight_matches:
        max_weights: list[float] = []
        min_weights: list[float] = []
        around_weights: list[float] = []
        for match in weight_matches:
            value = float(match.group("num")) * _WEIGHT_FACTORS[match.group("unit")]
            if value <= 0:
                continue
            prefix = money_text[max(0, match.start() - 30) : match.start()]
            suffix = money_text[match.end() : match.end() + 18]
            relation = _relation(prefix, suffix)
            if relation == "min":
                min_weights.append(value)
            elif relation == "around":
                around_weights.append(value)
            else:
                max_weights.append(value)

        if max_weights:
            result["max_weight_g"] = int(round(min(max_weights)))
        if min_weights:
            result["min_weight_g"] = int(round(max(min_weights)))
        if around_weights and result["max_weight_g"] is None:
            result["max_weight_g"] = int(round(around_weights[-1]))

    # ---------------- Polling rate ----------------
    polling_values: list[int] = []
    for match in _HZ_RE.finditer(money_text):
        value = float(match.group("num"))
        if match.group("kilo"):
            value *= 1000
        polling_values.append(int(round(value)))

    polling_context = bool(
        re.search(r"\b(?:polling|hz|tan so quet|do tre|rate)\b", folded)
    ) or "chuot" in categories
    for match in re.finditer(r"\b([1248])k\b", folded):
        value = int(match.group(1))
        # 4k/8k luon hieu la polling; 1k/2k can ngu canh chuot/polling
        if value >= 4 or polling_context:
            polling_values.append(value * 1000)
    if polling_context:
        for match in _POLLING_WORD_RE.finditer(folded):
            polling_values.append(int(match.group("num")))

    if polling_values:
        result["polling_rate_hz"] = max(polling_values)

    # ---------------- Ket noi ----------------
    result["connectivity"] = [
        name for name, pattern in _CONNECTIVITY_PATTERNS if pattern.search(folded)
    ]

    # ---------------- Thuoc tinh boolean ----------------
    def boolean_attribute(pattern: str) -> bool | None:
        match = re.search(pattern, folded)
        if match is None:
            return None
        prefix = folded[max(0, match.start() - 24):match.start()]
        return not bool(re.search(r"khong(?:\s+(?:co|can|ho|tro))*\s*$|without\s*$|no\s*$", prefix))

    result["hotswap"] = boolean_attribute(
        r"hot[\s-]?swap|thay switch|doi switch|socket\s*(?:3|5)\s*pin"
    )
    result["mac_support"] = boolean_attribute(r"\bmac\b|macos|mac os|macbook")
    result["has_mic"] = boolean_attribute(r"\bmic\b|micro")

    # "Chống ồn" của chuột/bàn phím là switch silent, của tai nghe là ANC.
    is_input_device = bool(set(categories) & {"chuot", "ban_phim"})
    noise_pattern = r"chong on|khu on|\banc\b|noise cancel|active noise"
    result["noise_cancelling"] = None if is_input_device else boolean_attribute(noise_pattern)
    quiet_pattern = r"\bsilent\b|im lang|khong on|it on|khong tieng|click em|go em|chuot em"
    if is_input_device:
        quiet_pattern += r"|chong on|khu on"
    result["silent"] = boolean_attribute(quiet_pattern)

    layout_match = re.search(r"(?<!\d)(60|65|75)\s*%", folded)
    if layout_match:
        result["layout"] = layout_match.group(1) + "%"
    elif re.search(r"\btkl\b|tenkeyless|\b87\s*(?:%|phim|keys?\b)|khong (?:co )?numpad", folded):
        result["layout"] = "TKL"
    elif re.search(r"full[\s-]?size|(?:\b104|\b108)\s*(?:phim|keys?\b)|co numpad|day du phim", folded):
        result["layout"] = "Fullsize"
    if result["layout"] and not categories:
        categories.append("ban_phim")
        result["category"] = "ban_phim"

    rapid_pattern = r"rapid\s*trigger|\brapid\b|hall effect|cam bien hall"
    if re.search(rapid_pattern, folded):
        result["rapid_trigger"] = not bool(re.search(r"khong (?:co |can )?(?:rapid|hall)", folded))

    if re.search(r"doi xung|\bambidextrous\b|\bsymmetrical\b", folded):
        result["hand_orientation"] = "symmetrical"
    elif re.search(r"cong thai hoc|\bergonomic\b", folded) and "chuot" in categories:
        result["hand_orientation"] = "ergonomic"

    switch_patterns = [
        ("Linear", r"\blinear\b|tuyen tinh|switch do|red switch|switch red"),
        ("Tactile", r"\btactile\b|switch nau|brown switch|switch brown|co khac"),
        ("Clicky", r"\bclicky\b|switch xanh|blue switch|switch blue"),
    ]
    for switch_name, pattern in switch_patterns:
        if re.search(pattern, folded):
            result["switch"] = switch_name
            break
    mouse_switch_match = re.search(r"\b(huano|omron|kailh|optical)\b", folded)
    if mouse_switch_match and "chuot" in categories:
        result["switch_type"] = mouse_switch_match.group(1)
        # "switch Omron" không phải yêu cầu tìm bàn phím.
        if "ban_phim" in categories and not re.search(r"ban phim|keyboard", folded):
            categories.remove("ban_phim")
            result["category"] = categories[0]

    for headphone_type, pattern in [
        ("in_ear", r"\biem\b|in[\s-]?ear|nhet tai|nhot tai"),
        ("on_ear", r"on[\s-]?ear"),
        ("over_ear", r"over[\s-]?ear|chup tai"),
        ("soundcard", r"sound\s*card|\bdac\b"),
    ]:
        if re.search(pattern, folded):
            result["headphone_type"] = headphone_type
            break

    # ---------------- Tu khoa ten model cu the (Model keyword) ----------------
    model_keywords: list[str] = []
    for m_tok in re.findall(r"\b(?:g\s*pro\s*x|super\s*light(?:\s*2)?|g502|g304|mx\s*master|viper|deathadder|orochi|basilisk|f75|f87|nb\s*f80|nb\s*f160|wh-1000xm5|cloud\s*ii|cloud\s*3|cloud\s*iii|x2\s*v2|sora|atlantis|maya|thorn|zero|hien|wan'er|waner|aeron)\b", folded):
        normalized_tok = re.sub(r"super\s+light", "superlight", m_tok.strip())
        model_keywords.append(normalized_tok)
    if model_keywords:
        result["keyword"] = model_keywords[0]

    # ---------------- Mau sac (Color) ----------------
    # Tránh bắt nhầm "switch đỏ/nâu/xanh" thành màu sản phẩm.
    color_text = re.sub(r"\bswitch\s+(?:do|nau|xanh|red|brown|blue|yellow|vang)\b", " ", folded)
    for color_key, pattern in [
        ("pink", r"(?:mau\s+)?\bhong\b|\bpink\b|\brose\b"),
        ("white", r"(?:mau\s+)?\btrang\b|\bwhite\b"),
        ("black", r"(?:mau\s+)?\bden\b|\bblack\b"),
        ("silver", r"(?:mau\s+)?\bbac\b|\bsilver\b"),
        ("gray", r"(?:mau\s+)?\bxam\b|\bgray\b|\bgrey\b"),
        ("purple", r"(?:mau\s+)?\btim\b|\bpurple\b"),
        ("orange", r"(?:mau\s+)?\bcam\b|\borange\b"),
        ("yellow", r"(?:mau\s+)?\bvang\b|\byellow\b"),
        ("green", r"(?:mau\s+)?xanh\s+la|\bgreen\b"),
        ("blue", r"(?:mau\s+)?xanh(?:\s+duong|\s+bien)?|\bblue\b|\bnavy\b|\bcyan\b"),
        ("red", r"(?:mau\s+)?\bdo\b|\bred\b"),
        ("brown", r"(?:mau\s+)?\bnau\b|\bbrown\b"),
    ]:
        if re.search(pattern, color_text):
            result["color"] = color_key
            break

    # ---------------- Cam bien chuot (Sensor) ----------------
    sensor_match = re.search(
        r"\b(paw\s*3950|paw\s*3395|paw\s*3370|3950|3395|3370|hero\s*25k|hero\s*2|hero|focus\s*pro|focus\+|aimpoint|bamf|darkfield)\b",
        folded,
    )
    if sensor_match:
        result["sensor"] = re.sub(r"\s+", " ", sensor_match.group(1)).strip().upper()

    # ---------------- Lot chuot (Mousepad: pad_type, mouse_control, speed, size) ----------------
    if "lot_chuot" in categories or re.search(r"\b(?:lot chuot|mouse\s*pad|pad chuot)\b", folded):
        for pad_type, pattern in [
            ("control", r"\bcontrol\b|kiem soat"),
            ("hybrid", r"\bhybrid\b|can bang"),
            ("speed", r"\bspeed\b|toc do|luot nhanh"),
        ]:
            if re.search(pattern, folded):
                result["pad_type"] = pad_type
                break
        if re.search(r"\b(xxxl|xxl|xl|l|m)\b", folded):
            size_m = re.search(r"\b(xxxl|xxl|xl|l|m)\b", folded)
            if size_m:
                result["size"] = size_m.group(1).upper()

    # ---------------- Tai trong toi da (Setup max_load_kg) ----------------
    load_match = re.search(
        r"(?:chiu tai|tai trong(?:\s+toi da)?|tai)\s*(?:>=|tren|tu|toi thieu)?\s*(\d+(?:\.\d+)?)\s*kg\b",
        folded,
    )
    if load_match:
        result["min_max_load_kg"] = float(load_match.group(1))

    return result
