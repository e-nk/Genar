from django.core.management.base import BaseCommand
from django_tenants.utils import schema_context
from apps.tenants.models import School
from apps.finance.models import Currency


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
        
        # Get all schools
        schools = School.objects.exclude(schema_name='public')
        
        for school in schools:
            with schema_context(school.schema_name):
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