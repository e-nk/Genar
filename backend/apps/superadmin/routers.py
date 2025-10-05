class MasterDatabaseRouter:
    """
    Routes superadmin models to master database.
    Allows tenant models to use default database.
    """
    
    master_apps = {'superadmin'}
    
    def db_for_read(self, model, **hints):
        if model._meta.app_label in self.master_apps:
            return 'master'
        return None  # Let Django decide
    
    def db_for_write(self, model, **hints):
        if model._meta.app_label in self.master_apps:
            return 'master'
        return None  # Let Django decide
    
    def allow_relation(self, obj1, obj2, **hints):
        # Allow all relations by default
        return None
    
    def allow_migrate(self, db, app_label, model_name=None, **hints):
        # Superadmin only migrates to master
        if app_label in self.master_apps:
            return db == 'master'
        
        # Tenants only migrate to default
        if app_label == 'tenants':
            return db == 'default'
        
        # Let other apps migrate to their natural database
        return None