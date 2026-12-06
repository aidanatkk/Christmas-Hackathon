"""Randomized bipartite matching; no database or web dependencies."""
from random import SystemRandom


def generate_draw(participants, exclusions=()):
    people = list(participants)
    if len(people) < 3:
        raise ValueError('At least 3 participants required')
    if len(set(people)) != len(people):
        raise ValueError('Duplicate participants')
    blocked = set()
    for a, b in exclusions:
        if a == b or a not in people or b not in people:
            raise ValueError('Invalid exclusion')
        blocked.update(((a, b), (b, a)))
    rng = SystemRandom()
    rng.shuffle(people)
    options = {}
    for giver in people:
        options[giver] = [r for r in people if r != giver and (giver, r) not in blocked]
        rng.shuffle(options[giver])
    owners = {}

    def augment(giver, seen):
        for receiver in options[giver]:
            if receiver in seen:
                continue
            seen.add(receiver)
            if receiver not in owners or augment(owners[receiver], seen):
                owners[receiver] = giver
                return True
        return False

    for giver in people:
        if not augment(giver, set()):
            raise ValueError('Draw is impossible with these exclusions')
    return {giver: receiver for receiver, giver in owners.items()}
