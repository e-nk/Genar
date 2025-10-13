from django.core.cache import cache
import logging

logger = logging.getLogger(__name__)


def invalidate_cache_pattern(pattern):
    """Delete all cache keys matching pattern."""
    try:
        cache.delete_pattern(pattern)
        logger.info(f"✅ Cache invalidated: {pattern}")
    except Exception as e:
        logger.warning(f"⚠️  Cache invalidation failed: {e}")


def get_cached_or_set(cache_key, callback, timeout=300):
    """Get from cache or execute callback and cache result."""
    cached_data = cache.get(cache_key)
    if cached_data:
        logger.info(f"✅ Cache HIT: {cache_key}")
        return cached_data
    
    logger.info(f"❌ Cache MISS: {cache_key}")
    data = callback()
    cache.set(cache_key, data, timeout=timeout)
    return data