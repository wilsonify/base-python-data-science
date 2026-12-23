"""Behaviour kept from the retired AMQP/MQTT strategy services (R18).

The services used to dispatch JSON payloads to dsl functions. Those services are
retired; these tests keep the same function-level cases covered with pytest.
"""
import math

import dsl


def test_vector_add_strategy_payload():
    assert dsl.vector_add([1, 2], [3, 4]) == [4, 6]


def test_dot_strategy_payload():
    assert dsl.dot([1, 2, 3], [4, 5, 6]) == 32


def test_mean_strategy_payload():
    assert math.isclose(dsl.mean([1.0, 2.0, 3.0, 4.0]), 2.5)


def test_knn_strategy_payload():
    points = [([0.0, 0.0], "A"), ([10.0, 10.0], "B")]
    assert dsl.knn_classify(1, points, [9.0, 9.0]) == "B"


def test_invalid_payload_raises_value_error():
    try:
        dsl.vector_add([1, 2], [1])
    except ValueError:
        pass
    else:
        raise AssertionError("expected ValueError for mismatched vector lengths")
