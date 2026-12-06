import itertools
import random
import pytest
from modules.draw.algorithm import generate_draw

@pytest.mark.parametrize('n', range(3, 21))
def test_valid(n):
    people = list(range(n))
    result = generate_draw(people)
    assert set(result) == set(result.values()) == set(people)
    assert all(a != b for a,b in result.items())

@pytest.mark.parametrize('people, exclusions', [([1,2], []), ([1,2,2], []), ([1,2,3], [(1,4)]), ([1,2,3], [(1,1)]), ([1,2,3], [(1,2)]), ([1,2,3,4], [(1,2),(1,3),(1,4)])])
def test_invalid(people, exclusions):
    with pytest.raises(ValueError):
        generate_draw(people, exclusions)

@pytest.mark.parametrize('seed', range(30))
def test_matching_against_brute_force(seed):
    rng = random.Random(seed)
    people = list(range(6))
    exclusions = [p for p in itertools.combinations(people,2) if rng.random()<0.45]
    blocked = set(exclusions) | {(b,a) for a,b in exclusions}
    def valid(pairs):
        return all(a != b and (a,b) not in blocked for a,b in pairs)
    possible = any(valid(zip(people,p)) for p in itertools.permutations(people))
    if possible:
        result = generate_draw(people, exclusions)
        assert set(result) == set(result.values()) == set(people)
        assert valid(result.items())
    else:
        with pytest.raises(ValueError):
            generate_draw(people, exclusions)
