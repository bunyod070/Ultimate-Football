from django.contrib.auth import authenticate, login, logout
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import Wallet
from .serializers import LoginSerializer, RegisterSerializer, TransactionSerializer


def user_payload(user):
    wallet = Wallet.objects.get(user=user)  # fresh read: the wallet is created by a signal
    return {
        "username": user.username,
        "display_name": user.profile.display_name,
        "level": user.profile.level,
        "coins": wallet.coins,
        "diamonds": wallet.diamonds,
    }


@api_view(["GET"])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def csrf(request):
    return Response({"csrfToken": get_token(request)})


class AuthThrottledView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class RegisterView(AuthThrottledView):
    def post(self, request):
        s = RegisterSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = s.save()
        login(request, user)
        return Response(user_payload(user), status=status.HTTP_201_CREATED)


class LoginView(AuthThrottledView):
    def post(self, request):
        s = LoginSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        user = authenticate(request, **s.validated_data)
        if user is None:
            return Response({"detail": "Invalid username or password."}, status=status.HTTP_400_BAD_REQUEST)
        login(request, user)
        return Response(user_payload(user))


class LogoutView(APIView):
    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(APIView):
    def get(self, request):
        return Response(user_payload(request.user))


class WalletView(APIView):
    def get(self, request):
        w = request.user.wallet
        txs = w.transactions.all()[:20]
        return Response({"coins": w.coins, "diamonds": w.diamonds,
                         "transactions": TransactionSerializer(txs, many=True).data})
