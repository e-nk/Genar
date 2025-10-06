from rest_framework.authentication import TokenAuthentication


class CookieTokenAuthentication(TokenAuthentication):
    """
    Token authentication from HTTP-only cookies.
    Falls back to header if cookie not present.
    """
    
    def authenticate(self, request):
        # Try to get token from cookie first
        token = request.COOKIES.get('auth_token')
        
        if token:
            return self.authenticate_credentials(token)
        
        # Fall back to header authentication
        return super().authenticate(request)