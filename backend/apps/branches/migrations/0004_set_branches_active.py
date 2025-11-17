from django.db import migrations


def set_all_branches_active(apps, schema_editor):
    """Set all existing branches to active"""
    Branch = apps.get_model('branches', 'Branch')
    Branch.objects.filter(is_active=False).update(is_active=True)
    print(f"Updated {Branch.objects.count()} branches to active status")


class Migration(migrations.Migration):

    dependencies = [
        ('branches', '0003_branch_logo_branch_serialize_students_from_and_more'),
    ]

    operations = [
        migrations.RunPython(set_all_branches_active, migrations.RunPython.noop),
    ]
