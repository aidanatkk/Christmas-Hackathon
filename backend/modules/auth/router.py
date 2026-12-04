from fastapi import APIRouter, Depends

from security import get_current_user

from .models import ProfileOut, ProfileUpdate
from .repository import get_auth_repository
from .service import AuthService

router = APIRouter(prefix="/me", tags=["auth"])


def get_service(repo=Depends(get_auth_repository)):
    return AuthService(repo)


@router.get("", response_model=ProfileOut)
def get_me(user=Depends(get_current_user), service=Depends(get_service)):
    return service.get_me(user)


@router.patch("", response_model=ProfileOut)
def update_me(body: ProfileUpdate, user=Depends(get_current_user), service=Depends(get_service)):
    return service.update_me(user, body)


@router.delete("")
def delete_me(user=Depends(get_current_user), service=Depends(get_service)):
    service.delete_me(user)
    return {"detail": "Account deleted"}
