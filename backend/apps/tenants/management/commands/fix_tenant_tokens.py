from django.core.management.base import BaseCommand
from django.db import connection
from apps.tenants.models import School


class Command(BaseCommand):
    help = 'Create authtoken_token table in all tenant schemas'

    def handle(self, *args, **options):
        tenants = School.objects.all()
        
        sql = """
        CREATE TABLE IF NOT EXISTS authtoken_token (
            key VARCHAR(40) PRIMARY KEY,
            created TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
            user_id INTEGER NOT NULL UNIQUE,
            CONSTRAINT authtoken_token_user_id_fkey 
                FOREIGN KEY (user_id) 
                REFERENCES auth_user(id) 
                ON DELETE CASCADE
        );
        
        CREATE INDEX IF NOT EXISTS authtoken_token_user_id_idx ON authtoken_token(user_id);
        """
        
        for tenant in tenants:
            try:
                connection.set_schema(tenant.schema_name)
                
                with connection.cursor() as cursor:
                    cursor.execute(sql)
                
                self.stdout.write(
                    self.style.SUCCESS(f'✅ Token table created for: {tenant.name}')
                )
            except Exception as e:
                self.stdout.write(
                    self.style.ERROR(f'❌ Failed for {tenant.name}: {e}')
                )
        
        connection.set_schema_to_public()
        self.stdout.write(self.style.SUCCESS('\n🎉 Done! All tenants have token tables.'))