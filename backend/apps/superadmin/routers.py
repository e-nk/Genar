class MasterDatabaseRouter:
    """
    Routes superadmin models to master database.
    All other models go to tenant database.
    """
    
    master_apps = {'superadmin'}
    
    def db_for_read(self, model, **hints):
        if model._meta.app_label in self.master_apps:
            return 'master'
        return 'default'
    
    def db_for_write(self, model, **hints):
        if model._meta.app_label in self.master_apps:
            return 'master'
        return 'default'
    
    def allow_relation(self, obj1, obj2, **hints):
        db1 = obj1._meta.app_label in self.master_apps
        db2 = obj2._meta.app_label in self.master_apps
        if db1 == db2:
            return True
        return False
    
    def allow_migrate(self, db, app_label, model_name=None, **hints):
        if app_label in self.master_apps:
            return db == 'master'
        return db == 'default'