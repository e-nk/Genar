# storage_backends.py

from storages.backends.s3boto3 import S3Boto3Storage
from django.conf import settings

# Custom R2 Storage Class
class CloudflareR2Storage(S3Boto3Storage):
    # Mandatory R2 settings
    access_key = settings.R2_ACCESS_KEY_ID
    secret_key = settings.R2_SECRET_ACCESS_KEY
    bucket_name = settings.R2_BUCKET_NAME
    endpoint_url = settings.R2_ENDPOINT_URL
    region_name = 'auto' # Keep R2's required 'auto' region

    # Public access settings
    default_acl = None # R2 ignores this, but safer to set
    querystring_auth = False # Important for public links

    # Custom domain configuration
    custom_domain = settings.AWS_S3_CUSTOM_DOMAIN

    # OPTIONAL: Define a root folder for media uploads
    # This will save files to 'media/' inside your bucket
    # location = 'media'