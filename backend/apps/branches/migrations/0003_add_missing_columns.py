# Generated manually to fix missing columns
from django.db import migrations, connection


def add_missing_columns(apps, schema_editor):
    """Add columns if they don't exist"""
    with connection.cursor() as cursor:
        # Check and add each column
        columns_to_add = [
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

        for col_name, col_type in columns_to_add:
            try:
                cursor.execute(f"ALTER TABLE branches ADD COLUMN IF NOT EXISTS {col_name} {col_type}")
                print(f"✅ Added column: {col_name}")
            except Exception as e:
                print(f"⚠️  Column {col_name} might already exist: {e}")


class Migration(migrations.Migration):

    dependencies = [
        ('branches', '0002_branch_level_branch_logo_and_more'),
    ]

    operations = [
        migrations.RunPython(add_missing_columns, reverse_code=migrations.RunPython.noop),
    ]
