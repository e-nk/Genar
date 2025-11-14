from django.core.management.base import BaseCommand
from django.db import connection
from apps.tenants.models import School


class Command(BaseCommand):
    help = 'Add missing columns to branches table in all tenant schemas'

    def handle(self, *args, **options):
        tenants = School.objects.exclude(schema_name='public')

        for tenant in tenants:
            self.stdout.write(f"\n=== Processing tenant: {tenant.schema_name} ===")
            connection.set_tenant(tenant)

            with connection.cursor() as cursor:
                # Check if table exists
                cursor.execute("""
                    SELECT EXISTS (
                        SELECT FROM information_schema.tables
                        WHERE table_schema = %s AND table_name = 'branches'
                    )
                """, [tenant.schema_name])

                if not cursor.fetchone()[0]:
                    self.stdout.write(self.style.WARNING(f"  ⚠️  branches table doesn't exist in {tenant.schema_name}"))
                    continue

                # Add columns one by one
                columns = [
                    ("logo", "VARCHAR(100)"),
                    ("type", "VARCHAR(20) DEFAULT 'school'"),
                    ("level", "VARCHAR(20) DEFAULT 'primary'"),
                    ("serialize_students_from", "INTEGER"),
                    ("student_number_prefix", "VARCHAR(10) DEFAULT ''"),
                    ("tax_id", "VARCHAR(50) DEFAULT ''"),
                    ("address", "TEXT DEFAULT ''"),
                    ("city", "VARCHAR(100) DEFAULT ''"),
                    ("phone", "VARCHAR(20) DEFAULT ''"),
                    ("email", "VARCHAR(254) DEFAULT ''"),
                    ("website", "VARCHAR(200) DEFAULT ''"),
                    ("is_active", "BOOLEAN DEFAULT TRUE"),
                    ("created_at", "TIMESTAMP WITH TIME ZONE DEFAULT NOW()"),
                    ("updated_at", "TIMESTAMP WITH TIME ZONE DEFAULT NOW()"),
                ]

                for col_name, col_def in columns:
                    try:
                        cursor.execute(f"""
                            DO $$
                            BEGIN
                                IF NOT EXISTS (
                                    SELECT FROM information_schema.columns
                                    WHERE table_schema = '{tenant.schema_name}'
                                    AND table_name = 'branches'
                                    AND column_name = '{col_name}'
                                ) THEN
                                    ALTER TABLE branches ADD COLUMN {col_name} {col_def};
                                    RAISE NOTICE '✅ Added column: {col_name}';
                                ELSE
                                    RAISE NOTICE '⏭️  Column already exists: {col_name}';
                                END IF;
                            END $$;
                        """)
                        self.stdout.write(f"  ✅ Processed column: {col_name}")
                    except Exception as e:
                        self.stdout.write(self.style.ERROR(f"  ❌ Error with column {col_name}: {e}"))

            self.stdout.write(self.style.SUCCESS(f"✅ Completed {tenant.schema_name}\n"))

        self.stdout.write(self.style.SUCCESS('\n🎉 All tenants processed!'))
