from storages.backends.s3boto3 import S3Boto3Storage


class PublicMediaStorage(S3Boto3Storage):
    """Custom storage backend that forces public-read ACL."""
    
    default_acl = 'public-read'
    file_overwrite = False
    custom_domain = None
    
    def __init__(self, **settings):
        super().__init__(**settings)
        # Force public-read on all uploads
        if 'ACL' not in self.object_parameters:
            self.object_parameters['ACL'] = 'public-read'
    
    def _save(self, name, content):
        """Override save to ensure public ACL."""
        # Call parent save
        saved_name = super()._save(name, content)
        
        # Explicitly set ACL after upload
        try:
            obj = self.bucket.Object(saved_name)
            obj.Acl().put(ACL='public-read')
        except Exception as e:
            print(f"Warning: Could not set ACL for {saved_name}: {e}")
        
        return saved_name