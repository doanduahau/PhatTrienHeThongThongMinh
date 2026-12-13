"""Regressions for natural language filters backed by existing DB attributes."""

import pytest

from src.algorithms.nb_regex.hard_rules import extract_hard_constraints
from src.algorithms.nb_regex.search_engine import SmartSearchEngine


@pytest.mark.parametrize("query, expected", [
    ("chuột chống ồn dưới 1 triệu", {"categories": ["chuot"], "silent": True, "noise_cancelling": None, "max_price": 1000000}),
    ("tai nghe chống ồn", {"noise_cancelling": True, "silent": None}),
    ("bàn phím layout 87%", {"layout": "TKL"}),
    ("bàn phím 87 phím", {"layout": "TKL"}),
    ("bàn phím 65%", {"layout": "65%"}),
    ("bàn phím tenkeyless", {"layout": "TKL"}),
    ("bàn phím fullsize", {"layout": "Fullsize"}),
    ("chuột công thái học dưới 55g", {"hand_orientation": "ergonomic", "max_weight_g": 55}),
    ("chuột đối xứng", {"hand_orientation": "symmetrical"}),
    ("bàn phím rapid trigger", {"rapid_trigger": True}),
    ("bàn phím không có rapid trigger", {"rapid_trigger": False}),
    ("bàn phím switch đỏ hotswap", {"switch": "Linear", "hotswap": True}),
    ("chuột switch Omron", {"categories": ["chuot"], "switch_type": "omron"}),
    ("chuột switch silent", {"categories": ["chuot"], "silent": True}),
    ("tai nghe không có mic", {"has_mic": False}),
    ("tai nghe không ANC", {"noise_cancelling": False}),
    ("bàn phím không hotswap", {"hotswap": False}),
    ("bàn phím không hỗ trợ macOS", {"mac_support": False}),
    ("tai nghe IEM", {"headphone_type": "in_ear"}),
    ("tai nghe over-ear có mic", {"headphone_type": "over_ear", "has_mic": True}),
])
def test_attributes(query, expected):
    actual = extract_hard_constraints(query)
    for key, value in expected.items():
        assert actual[key] == value, (key, actual)


def test_usage_words_do_not_imply_hardware_filters(tmp_path):
    engine = SmartSearchEngine(tmp_path / "absent.joblib")
    parsed = engine.process_query("chuột chơi MOBA Valorant văn phòng")
    constraints = parsed["hard_constraints"]
    assert parsed["should_query_db"] is True
    assert "soft_tags" not in parsed
    assert constraints["polling_rate_hz"] is None
    assert constraints["rapid_trigger"] is None
    assert constraints["silent"] is None


def test_empty_query_has_no_soft_tags(tmp_path):
    engine = SmartSearchEngine(tmp_path / "absent.joblib")
    parsed = engine.process_query(" ")
    assert parsed["should_query_db"] is False
    assert "soft_tags" not in parsed
