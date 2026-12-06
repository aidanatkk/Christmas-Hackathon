from types import SimpleNamespace
from uuid import uuid4
from fastapi.testclient import TestClient
from main import app
from security import require_group_member
from modules.chat.router import get_chat_repository


def test_chat_contract():
    group, user, chat, msg = [uuid4() for _ in range(4)]
    calls = []
    class Repo:
        def call(self, name, access, **kwargs):
            calls.append((name, access.user_id, kwargs))
            if name == 'chat_list':
                return [{'id': chat, 'type': 'santa', 'title': 'Secret Santa', 'giver_id': str(uuid4())}]
            row = {'id': msg, 'content': 'hello', 'is_mine': True, 'created_at': '2026-12-06T00:00:00Z', 'sender_id': str(user)}
            return [row] if name == 'chat_read' else row
    app.dependency_overrides[require_group_member] = lambda: SimpleNamespace(group_id=group,user_id=user)
    app.dependency_overrides[get_chat_repository] = Repo
    try:
        client = TestClient(app)
        base = f'/api/v1/groups/{group}/chats'
        r = client.get(base)
        assert r.status_code == 200 and 'giver_id' not in r.json()[0]
        path = f'{base}/{chat}/messages'
        r = client.get(path)
        assert r.status_code == 200 and 'sender_id' not in r.json()[0]
        r = client.post(path,json={'content':' hello '})
        assert r.status_code == 201 and 'sender_id' not in r.json()
        assert calls[-1] == ('chat_send',user,{'p_chat_id':str(chat),'p_content':'hello'})
        for body in [{'content':' '},{'content':'x'*1001},{'content':'hello','sender_id':str(uuid4())}]:
            assert client.post(path,json=body).status_code == 422
    finally:
        app.dependency_overrides.clear()
