from django.core.management.base import BaseCommand
from django_tenants.utils import schema_context
from apps.tenants.models import School
from apps.finance.models import Currency
from django.db import connection


class Command(BaseCommand):
    help = 'Seed currencies for all tenants'

    def handle(self, *args, **options):
        currencies_data = [
            {'code': 'KES', 'name': 'Kenyan Shilling', 'symbol': 'KSh'},
            {'code': 'USD', 'name': 'US Dollar', 'symbol': '$'},
            {'code': 'EUR', 'name': 'Euro', 'symbol': '€'},
            {'code': 'GBP', 'name': 'British Pound', 'symbol': '£'},
            {'code': 'TZS', 'name': 'Tanzanian Shilling', 'symbol': 'TSh'},
            {'code': 'UGX', 'name': 'Ugandan Shilling', 'symbol': 'USh'},
            {'code': 'RWF', 'name': 'Rwandan Franc', 'symbol': 'RF'},
            {'code': 'SSP', 'name': 'South Sudanese Pound', 'symbol': '£'},
            {'code': 'SOS', 'name': 'Somali Shilling', 'symbol': 'Sh'},
            {'code': 'EGP', 'name': 'Egyptian Pound', 'symbol': 'E£'},
        ]
        
        schools = School.objects.exclude(schema_name='public')
        
        for school in schools:
            with schema_context(school.schema_name):
                # Check if finance_currency table exists
                with connection.cursor() as cursor:
                    cursor.execute("""
                        SELECT EXISTS (
                            SELECT FROM information_schema.tables 
                            WHERE table_schema = current_schema()
                            AND table_name = 'finance_currency'
                        );
                    """)
                    table_exists = cursor.fetchone()[0]
                
                if not table_exists:
                    self.stdout.write(
                        self.style.WARNING(
                            f'⚠️  {school.name}: finance_currency table does not exist. Run migrations first!'
                        )
                    )
                    continue
                
                self.stdout.write(f'Seeding currencies for {school.name}...')
                
                for curr_data in currencies_data:
                    currency, created = Currency.objects.get_or_create(
                        code=curr_data['code'],
                        defaults={
                            'name': curr_data['name'],
                            'symbol': curr_data['symbol']
                        }
                    )
                    if created:
                        self.stdout.write(f'  ✅ Created {currency.code}')
                    else:
                        self.stdout.write(f'  ⏭️  {currency.code} already exists')
        
        self.stdout.write(self.style.SUCCESS('\n✅ All currencies seeded successfully!'))