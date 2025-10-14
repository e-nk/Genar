from django.core.management.base import BaseCommand
from django_tenants.utils import schema_context, get_tenant_model
from apps.roles.models import Permission, Role


class Command(BaseCommand):
    help = 'Seed all system permissions and default roles for all tenants'

    def add_arguments(self, parser):
        parser.add_argument(
            '--schema',
            type=str,
            help='Specific schema to seed (optional)',
        )

    def handle(self, *args, **options):
        TenantModel = get_tenant_model()
        
        # Get specific schema or all tenants
        if options.get('schema'):
            tenants = TenantModel.objects.filter(schema_name=options['schema'])
        else:
            # Exclude public schema
            tenants = TenantModel.objects.exclude(schema_name='public')
        
        if not tenants.exists():
            self.stdout.write(self.style.ERROR('No tenants found'))
            return
        
        for tenant in tenants:
            self.stdout.write(f'\n{"="*60}')
            self.stdout.write(f'Seeding permissions for: {tenant.schema_name}')
            self.stdout.write(f'{"="*60}\n')
            
            with schema_context(tenant.schema_name):
                self.seed_for_tenant(tenant)
        
        self.stdout.write(self.style.SUCCESS(f'\n🎉 Seeding completed for {tenants.count()} tenant(s)!'))

    def seed_for_tenant(self, tenant):
        """Seed permissions and roles for a specific tenant."""
        
        # Define all permissions
        permissions_data = [
            # Academics (27)
            {'codename': 'view_academics', 'name': 'View Academics', 'module': 'academics'},
            {'codename': 'manage_academics', 'name': 'Manage Academics', 'module': 'academics'},
            {'codename': 'view_academic_reports', 'name': 'View Academic Reports', 'module': 'academics'},
            {'codename': 'view_assessment', 'name': 'View Assessment', 'module': 'academics'},
            {'codename': 'create_assessment', 'name': 'Create Assessment', 'module': 'academics'},
            {'codename': 'update_assessment', 'name': 'Update Assessment', 'module': 'academics'},
            {'codename': 'delete_assessment', 'name': 'Delete Assessment', 'module': 'academics'},
            {'codename': 'view_result', 'name': 'View Result', 'module': 'academics'},
            {'codename': 'create_result', 'name': 'Create Result', 'module': 'academics'},
            {'codename': 'update_result', 'name': 'Update Result', 'module': 'academics'},
            {'codename': 'delete_result', 'name': 'Delete Result', 'module': 'academics'},
            {'codename': 'view_classroom', 'name': 'View Classroom', 'module': 'academics'},
            {'codename': 'create_classroom', 'name': 'Create Classroom', 'module': 'academics'},
            {'codename': 'update_classroom', 'name': 'Update Classroom', 'module': 'academics'},
            {'codename': 'delete_classroom', 'name': 'Delete Classroom', 'module': 'academics'},
            {'codename': 'manage_academic_years', 'name': 'Manage Academic Years', 'module': 'academics'},
            {'codename': 'manage_classroom', 'name': 'Manage Classroom', 'module': 'academics'},
            {'codename': 'view_all_classrooms', 'name': 'View All Classrooms', 'module': 'academics'},
            {'codename': 'view_attendance', 'name': 'View Attendance', 'module': 'academics'},
            {'codename': 'take_attendance', 'name': 'Take Attendance', 'module': 'academics'},
            {'codename': 'manage_attendance', 'name': 'Manage Attendance', 'module': 'academics'},
            {'codename': 'view_library', 'name': 'View Library', 'module': 'academics'},
            {'codename': 'manage_library', 'name': 'Manage Library', 'module': 'academics'},
            {'codename': 'create_incident', 'name': 'Create Incident', 'module': 'academics'},
            {'codename': 'view_discipline', 'name': 'View Discipline', 'module': 'academics'},
            {'codename': 'manage_discipline', 'name': 'Manage Discipline', 'module': 'academics'},
            {'codename': 'view_discipline_reports', 'name': 'View Discipline Reports', 'module': 'academics'},
            
            # Branch (6)
            {'codename': 'view_branch', 'name': 'View Branch', 'module': 'branch'},
            {'codename': 'create_branch', 'name': 'Create Branch', 'module': 'branch'},
            {'codename': 'update_branch', 'name': 'Update Branch', 'module': 'branch'},
            {'codename': 'delete_branch', 'name': 'Delete Branch', 'module': 'branch'},
            {'codename': 'cross_branch_access', 'name': 'Cross-Branch Access', 'module': 'branch'},
            {'codename': 'view_branch_dashboard', 'name': 'View Branch Dashboard', 'module': 'branch'},
            
            # Calendar (4)
            {'codename': 'view_event', 'name': 'View Event', 'module': 'calendar'},
            {'codename': 'create_event', 'name': 'Create Event', 'module': 'calendar'},
            {'codename': 'update_event', 'name': 'Update Event', 'module': 'calendar'},
            {'codename': 'delete_event', 'name': 'Delete Event', 'module': 'calendar'},
            
            # Communication (12)
            {'codename': 'view_sms', 'name': 'View Sms', 'module': 'communication'},
            {'codename': 'create_sms', 'name': 'Create Sms', 'module': 'communication'},
            {'codename': 'update_sms', 'name': 'Update Sms', 'module': 'communication'},
            {'codename': 'delete_sms', 'name': 'Delete Sms', 'module': 'communication'},
            {'codename': 'view_email', 'name': 'View Email', 'module': 'communication'},
            {'codename': 'create_email', 'name': 'Create Email', 'module': 'communication'},
            {'codename': 'update_email', 'name': 'Update Email', 'module': 'communication'},
            {'codename': 'delete_email', 'name': 'Delete Email', 'module': 'communication'},
            {'codename': 'view_contact_group', 'name': 'View Contact Group', 'module': 'communication'},
            {'codename': 'create_contact_group', 'name': 'Create Contact Group', 'module': 'communication'},
            {'codename': 'manage_sms_template', 'name': 'Manage Sms Template', 'module': 'communication'},
            {'codename': 'manage_sms_settings', 'name': 'Manage Sms Settings', 'module': 'communication'},
            
            # Data Import (2)
            {'codename': 'view_data_import', 'name': 'View Data Import', 'module': 'data_import'},
            {'codename': 'manage_data_import', 'name': 'Manage Data Import', 'module': 'data_import'},
            
            # Donations (13)
            {'codename': 'view_donation', 'name': 'View Donation', 'module': 'donations'},
            {'codename': 'create_donation', 'name': 'Create Donation', 'module': 'donations'},
            {'codename': 'update_donation', 'name': 'Update Donation', 'module': 'donations'},
            {'codename': 'delete_donation', 'name': 'Delete Donation', 'module': 'donations'},
            {'codename': 'view_student_donation', 'name': 'View Student Donation', 'module': 'donations'},
            {'codename': 'view_donor_expense', 'name': 'View Donor Expense', 'module': 'donations'},
            {'codename': 'create_student_donation', 'name': 'Create Student Donation', 'module': 'donations'},
            {'codename': 'create_donor_expense', 'name': 'Create Donor Expense', 'module': 'donations'},
            {'codename': 'update_student_donation', 'name': 'Update Student Donation', 'module': 'donations'},
            {'codename': 'update_donor_expense', 'name': 'Update Donor Expense', 'module': 'donations'},
            {'codename': 'delete_student_donation', 'name': 'Delete Student Donation', 'module': 'donations'},
            {'codename': 'delete_donor_expense', 'name': 'Delete Donor Expense', 'module': 'donations'},
            {'codename': 'view_donations', 'name': 'View Donations', 'module': 'donations'},
            
            # Finance (42)
            {'codename': 'view_invoice', 'name': 'View Invoice', 'module': 'finance'},
            {'codename': 'create_invoice', 'name': 'Create Invoice', 'module': 'finance'},
            {'codename': 'update_invoice', 'name': 'Update Invoice', 'module': 'finance'},
            {'codename': 'delete_invoice', 'name': 'Delete Invoice', 'module': 'finance'},
            {'codename': 'view_receipt', 'name': 'View Receipt', 'module': 'finance'},
            {'codename': 'create_receipt', 'name': 'Create Receipt', 'module': 'finance'},
            {'codename': 'update_receipt', 'name': 'Update Receipt', 'module': 'finance'},
            {'codename': 'delete_receipt', 'name': 'Delete Receipt', 'module': 'finance'},
            {'codename': 'view_credit_note', 'name': 'View Credit Note', 'module': 'finance'},
            {'codename': 'create_credit_note', 'name': 'Create Credit Note', 'module': 'finance'},
            {'codename': 'update_credit_note', 'name': 'Update Credit Note', 'module': 'finance'},
            {'codename': 'delete_credit_note', 'name': 'Delete Credit Note', 'module': 'finance'},
            {'codename': 'view_refund', 'name': 'View Refund', 'module': 'finance'},
            {'codename': 'create_refund', 'name': 'Create Refund', 'module': 'finance'},
            {'codename': 'update_refund', 'name': 'Update Refund', 'module': 'finance'},
            {'codename': 'delete_refund', 'name': 'Delete Refund', 'module': 'finance'},
            {'codename': 'view_expense', 'name': 'View Expense', 'module': 'finance'},
            {'codename': 'create_expense', 'name': 'Create Expense', 'module': 'finance'},
            {'codename': 'update_expense', 'name': 'Update Expense', 'module': 'finance'},
            {'codename': 'delete_expense', 'name': 'Delete Expense', 'module': 'finance'},
            {'codename': 'view_debit_note', 'name': 'View Debit Note', 'module': 'finance'},
            {'codename': 'create_debit_note', 'name': 'Create Debit Note', 'module': 'finance'},
            {'codename': 'update_debit_note', 'name': 'Update Debit Note', 'module': 'finance'},
            {'codename': 'delete_debit_note', 'name': 'Delete Debit Note', 'module': 'finance'},
            {'codename': 'view_supplier_bill', 'name': 'View Supplier Bill', 'module': 'finance'},
            {'codename': 'create_supplier_bill', 'name': 'Create Supplier Bill', 'module': 'finance'},
            {'codename': 'update_supplier_bill', 'name': 'Update Supplier Bill', 'module': 'finance'},
            {'codename': 'delete_supplier_bill', 'name': 'Delete Supplier Bill', 'module': 'finance'},
            {'codename': 'view_supplier_payment', 'name': 'View Supplier Payment', 'module': 'finance'},
            {'codename': 'create_supplier_payment', 'name': 'Create Supplier Payment', 'module': 'finance'},
            {'codename': 'update_supplier_payment', 'name': 'Update Supplier Payment', 'module': 'finance'},
            {'codename': 'delete_supplier_payment', 'name': 'Delete Supplier Payment', 'module': 'finance'},
            {'codename': 'view_journal_entry', 'name': 'View Journal Entry', 'module': 'finance'},
            {'codename': 'create_journal_entry', 'name': 'Create Journal Entry', 'module': 'finance'},
            {'codename': 'view_account', 'name': 'View Account', 'module': 'finance'},
            {'codename': 'create_account', 'name': 'Create Account', 'module': 'finance'},
            {'codename': 'view_fee_structure', 'name': 'View Fee Structure', 'module': 'finance'},
            {'codename': 'create_fee_structure', 'name': 'Create Fee Structure', 'module': 'finance'},
            {'codename': 'view_finance', 'name': 'View Finance', 'module': 'finance'},
            {'codename': 'view_finance_reports', 'name': 'View Finance Reports', 'module': 'finance'},
            {'codename': 'manage_finance_settings', 'name': 'Manage Finance Settings', 'module': 'finance'},
            {'codename': 'manage_waiver', 'name': 'Manage Waiver', 'module': 'finance'},
            
            # Human Resource (12)
            {'codename': 'view_leave', 'name': 'View Leave', 'module': 'human_resource'},
            {'codename': 'create_leave', 'name': 'Create Leave', 'module': 'human_resource'},
            {'codename': 'update_leave', 'name': 'Update Leave', 'module': 'human_resource'},
            {'codename': 'delete_leave', 'name': 'Delete Leave', 'module': 'human_resource'},
            {'codename': 'view_salary_advance', 'name': 'View Salary Advance', 'module': 'human_resource'},
            {'codename': 'create_salary_advance', 'name': 'Create Salary Advance', 'module': 'human_resource'},
            {'codename': 'update_salary_advance', 'name': 'Update Salary Advance', 'module': 'human_resource'},
            {'codename': 'delete_salary_advance', 'name': 'Delete Salary Advance', 'module': 'human_resource'},
            {'codename': 'view_human_resource', 'name': 'View Human Resource', 'module': 'human_resource'},
            {'codename': 'view_payslip', 'name': 'View Payslip', 'module': 'human_resource'},
            {'codename': 'manage_human_resource', 'name': 'Manage Human Resource', 'module': 'human_resource'},
            {'codename': 'manage_payroll', 'name': 'Manage Payroll', 'module': 'human_resource'},
            
            # Inventory (4)
            {'codename': 'view_store', 'name': 'View Store', 'module': 'inventory'},
            {'codename': 'manage_store_item', 'name': 'Manage Store Item', 'module': 'inventory'},
            {'codename': 'manage_store_stock', 'name': 'Manage Store Stock', 'module': 'inventory'},
            {'codename': 'delete_store_stock', 'name': 'Delete Store Stock', 'module': 'inventory'},
            
            # People (31)
            {'codename': 'view_staff', 'name': 'View Staff', 'module': 'people'},
            {'codename': 'create_staff', 'name': 'Create Staff', 'module': 'people'},
            {'codename': 'update_staff', 'name': 'Update Staff', 'module': 'people'},
            {'codename': 'delete_staff', 'name': 'Delete Staff', 'module': 'people'},
            {'codename': 'view_parent', 'name': 'View Parent', 'module': 'people'},
            {'codename': 'create_parent', 'name': 'Create Parent', 'module': 'people'},
            {'codename': 'update_parent', 'name': 'Update Parent', 'module': 'people'},
            {'codename': 'delete_parent', 'name': 'Delete Parent', 'module': 'people'},
            {'codename': 'view_contact', 'name': 'View Contact', 'module': 'people'},
            {'codename': 'create_contact', 'name': 'Create Contact', 'module': 'people'},
            {'codename': 'update_contact', 'name': 'Update Contact', 'module': 'people'},
            {'codename': 'delete_contact', 'name': 'Delete Contact', 'module': 'people'},
            {'codename': 'view_supplier', 'name': 'View Supplier', 'module': 'people'},
            {'codename': 'create_supplier', 'name': 'Create Supplier', 'module': 'people'},
            {'codename': 'update_supplier', 'name': 'Update Supplier', 'module': 'people'},
            {'codename': 'delete_supplier', 'name': 'Delete Supplier', 'module': 'people'},
            {'codename': 'view_customer', 'name': 'View Customer', 'module': 'people'},
            {'codename': 'create_customer', 'name': 'Create Customer', 'module': 'people'},
            {'codename': 'view_donor', 'name': 'View Donor', 'module': 'people'},
            {'codename': 'manage_donor', 'name': 'Manage Donor', 'module': 'people'},
            {'codename': 'view_board', 'name': 'View Board', 'module': 'people'},
            {'codename': 'manage_board', 'name': 'Manage Board', 'module': 'people'},
            {'codename': 'view_user', 'name': 'View User', 'module': 'people'},
            {'codename': 'create_user', 'name': 'Create User', 'module': 'people'},
            {'codename': 'update_user', 'name': 'Update User', 'module': 'people'},
            {'codename': 'delete_user', 'name': 'Delete User', 'module': 'people'},
            {'codename': 'view_student', 'name': 'View Student', 'module': 'people'},
            {'codename': 'create_student', 'name': 'Create Student', 'module': 'people'},
            {'codename': 'update_student', 'name': 'Update Student', 'module': 'people'},
            {'codename': 'delete_student', 'name': 'Delete Student', 'module': 'people'},
            {'codename': 'view_people', 'name': 'View People', 'module': 'people'},
            
            # Role (2)
            {'codename': 'view_role', 'name': 'View Role', 'module': 'role'},
            {'codename': 'manage_role', 'name': 'Manage Role', 'module': 'role'},
            
            # Sales (12)
            {'codename': 'view_sales_invoice', 'name': 'View Sales Invoice', 'module': 'sales'},
            {'codename': 'create_sales_invoice', 'name': 'Create Sales Invoice', 'module': 'sales'},
            {'codename': 'update_sales_invoice', 'name': 'Update Sales Invoice', 'module': 'sales'},
            {'codename': 'delete_sales_invoice', 'name': 'Delete Sales Invoice', 'module': 'sales'},
            {'codename': 'view_sales_receipt', 'name': 'View Sales Receipt', 'module': 'sales'},
            {'codename': 'create_sales_receipt', 'name': 'Create Sales Receipt', 'module': 'sales'},
            {'codename': 'update_sales_receipt', 'name': 'Update Sales Receipt', 'module': 'sales'},
            {'codename': 'delete_sales_receipt', 'name': 'Delete Sales Receipt', 'module': 'sales'},
            {'codename': 'view_sales_credit_note', 'name': 'View Sales Credit Note', 'module': 'sales'},
            {'codename': 'create_sales_credit_note', 'name': 'Create Sales Credit Note', 'module': 'sales'},
            {'codename': 'update_sales_credit_note', 'name': 'Update Sales Credit Note', 'module': 'sales'},
            {'codename': 'delete_sales_credit_note', 'name': 'Delete Sales Credit Note', 'module': 'sales'},
            
            # Transport (12)
            {'codename': 'view_transport', 'name': 'View Transport', 'module': 'transport'},
            {'codename': 'manage_transport', 'name': 'Manage Transport', 'module': 'transport'},
            {'codename': 'view_route', 'name': 'View Route', 'module': 'transport'},
            {'codename': 'create_route', 'name': 'Create Route', 'module': 'transport'},
            {'codename': 'update_route', 'name': 'Update Route', 'module': 'transport'},
            {'codename': 'delete_route', 'name': 'Delete Route', 'module': 'transport'},
            {'codename': 'view_vehicle', 'name': 'View Vehicle', 'module': 'transport'},
            {'codename': 'create_vehicle', 'name': 'Create Vehicle', 'module': 'transport'},
            {'codename': 'update_vehicle', 'name': 'Update Vehicle', 'module': 'transport'},
            {'codename': 'delete_vehicle', 'name': 'Delete Vehicle', 'module': 'transport'},
            {'codename': 'assign_driver', 'name': 'Assign Driver', 'module': 'transport'},
            {'codename': 'view_transport_reports', 'name': 'View Transport Reports', 'module': 'transport'},
        ]
        
        # Create permissions
        created_count = 0
        for perm_data in permissions_data:
            permission, created = Permission.objects.get_or_create(
                codename=perm_data['codename'],
                defaults={
                    'name': perm_data['name'],
                    'module': perm_data['module']
                }
            )
            if created:
                created_count += 1
        
        self.stdout.write(self.style.SUCCESS(f"✅ Created {created_count} new permissions"))
        self.stdout.write(self.style.SUCCESS(f"📊 Total permissions: {Permission.objects.count()}"))
        
        # Create default roles (Super Admin and None)
        self.stdout.write('\nCreating default roles...')
        
        # Super Admin - All permissions
        super_admin_role, created = Role.objects.get_or_create(
            name='Super Admin',
            defaults={
                'description': 'Full system access - cannot be modified',
                'is_default': True,
                'is_editable': False
            }
        )
        
        if created:
            # Assign all permissions
            all_permissions = Permission.objects.all()
            super_admin_role.permissions.set(all_permissions)
            self.stdout.write(self.style.SUCCESS(f"✅ Created Super Admin role with {all_permissions.count()} permissions"))
        else:
            self.stdout.write(self.style.WARNING("⚠️  Super Admin role already exists"))
        
        # None - No permissions
        none_role, created = Role.objects.get_or_create(
            name='None',
            defaults={
                'description': 'No permissions - cannot be modified',
                'is_default': True,
                'is_editable': False
            }
        )
        
        if created:
            self.stdout.write(self.style.SUCCESS("✅ Created None role with 0 permissions"))
        else:
            self.stdout.write(self.style.WARNING("⚠️  None role already exists"))