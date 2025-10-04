from django.http import JsonResponse


def ratelimit_handler(request, exception):
    """Custom handler for rate limit exceeded."""
    return JsonResponse(
        {
            'error': 'Rate limit exceeded',
            'message': 'Too many requests. Please try again later.'
        },
        status=429
    )