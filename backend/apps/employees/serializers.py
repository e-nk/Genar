from asyncio.log import logger
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Employee, EmployeeStudent, StaffSubject
from apps.roles.models import StaffRole

User = get_user_model()


class EmployeeListSerializer(serializers.ModelSerializer):
    """Serializer for employee list view."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    has_user_account = serializers.SerializerMethodField()
    has_system_access = serializers.SerializerMethodField()
    classroom_count = serializers.SerializerMethodField()
    roles = serializers.SerializerMethodField()

    class Meta:
        model = Employee
        fields = [
            'id', 'employee_id', 'first_name', 'middle_name', 'last_name',
            'full_name', 'gender',
            'email', 'phone', 'job_title', 'department', 'branch', 'branch_name',
            'employment_type', 'employment_status', 'date_of_joining',
            'is_active', 'has_user_account', 'has_system_access', 'classroom_count', 'photo', 'roles'
        ]
        read_only_fields = ['id', 'employee_id', 'full_name', 'is_active']

    def get_has_user_account(self, obj):
        return obj.user is not None

    def get_has_system_access(self, obj):
        return obj.user is not None

    def get_classroom_count(self, obj):
        """Count classrooms assigned to this teacher."""
        return obj.classes_taught.filter(is_active=True).count()

    def get_roles(self, obj):
        """Get assigned roles."""
        if obj.user:
            staff_roles = StaffRole.objects.filter(user=obj.user).select_related('role')
            return [{'id': sr.role.id, 'name': sr.role.name} for sr in staff_roles]
        return []


class EmployeeDetailSerializer(serializers.ModelSerializer):
    """Serializer for employee detail view."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    roles = serializers.SerializerMethodField()
    
    class Meta:
        model = Employee
        fields = [
            'id', 'employee_id', 'first_name', 'last_name', 'middle_name',
            'full_name', 'email', 'phone', 'alternative_phone',
            'date_of_birth', 'gender', 'national_id', 'country', 'religion',
            'document_type', 'document_number', 'address',
            'branch', 'branch_name', 'employment_type', 'employment_status',
            'date_of_joining', 'date_of_leaving', 'job_title', 'department',
            'photo', 'emergency_contact_name', 'emergency_contact_phone',
            'emergency_contact_relationship', 'notes', 'is_active',
            'has_system_access', 'user', 'roles', 'created_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'employee_id', 'full_name', 'has_system_access', 'is_active',
            'created_by_name', 'created_at', 'updated_at'
        ]

    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None
    
    def get_roles(self, obj):
        """Get assigned roles with details."""
        if obj.user:
            staff_roles = StaffRole.objects.filter(user=obj.user).select_related('role', 'branch')
            return [{
                'id': sr.id,
                'role_id': sr.role.id,
                'role_name': sr.role.name,
                'branch_id': sr.branch.id if sr.branch else None,
                'branch_name': sr.branch.name if sr.branch else None,
                'assigned_at': sr.assigned_at
            } for sr in staff_roles]
        return []


class EmployeeCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating employees."""
    create_user_account = serializers.BooleanField(
        write_only=True,
        required=False,
        default=False,
        help_text='Create user account for system access'
    )
    password = serializers.CharField(
        write_only=True,
        required=False,
        min_length=8,
        help_text='Password for user account (required if create_user_account=True)'
    )
    role = serializers.IntegerField(
        write_only=True,
        required=False,
        allow_null=True,
        help_text='Role ID to assign (automatically creates user account)'
    )

    class Meta:
        model = Employee
        fields = [
            'first_name', 'last_name', 'middle_name', 'email', 'phone',
            'alternative_phone', 'date_of_birth', 'gender', 'national_id',
            'country', 'religion', 'document_type', 'document_number',
            'address', 'branch', 'employment_type', 'employment_status',
            'date_of_joining', 'job_title', 'department', 'photo',
            'emergency_contact_name', 'emergency_contact_phone',
            'emergency_contact_relationship', 'notes', 'is_active',
            'create_user_account', 'password', 'role'
        ]
        read_only_fields = ['date_of_joining']
    
    def validate(self, data):
        """Validate employee data."""
        create_user = data.get('create_user_account', False)
        password = data.get('password')
        
        if create_user and not password:
            raise serializers.ValidationError({
                'password': 'Password is required when creating user account'
            })
        
        return data
    
    def create(self, validated_data):
        """Create employee and optionally user account with invite email."""
        from django.utils import timezone
        from datetime import timedelta
        from django.db import connection
        from .models import EmployeeInviteToken

        create_user = validated_data.pop('create_user_account', False)
        password = validated_data.pop('password', None)
        role_id = validated_data.pop('role', None)

        # Create employee
        employee = Employee.objects.create(**validated_data)

        # If role is specified, create user account and assign role
        if role_id:
            # Generate random password (user will set their own via invite link)
            import secrets
            import string
            alphabet = string.ascii_letters + string.digits + string.punctuation
            temp_password = ''.join(secrets.choice(alphabet) for i in range(24))

            # Create user account with temporary password
            user = User.objects.create_user(
                username=employee.email,
                email=employee.email,
                password=temp_password,
                first_name=employee.first_name,
                last_name=employee.last_name,
                is_active=True,
                is_staff=False
            )
            employee.user = user
            employee.save()

            # Assign role
            from apps.roles.models import Role, StaffRole
            try:
                role = Role.objects.get(id=role_id)

                # If Super Admin role, grant is_staff status for full system access
                if 'super admin' in role.name.lower() or (role.is_default and 'admin' in role.name.lower()):
                    user.is_staff = True
                    user.save()
                    logger.info(f"✅ Granted is_staff=True to {employee.email} for Super Admin role")

                StaffRole.objects.create(
                    user=user,
                    role=role,
                    branch_id=None,  # All branches
                    assigned_by=self.context.get('request').user if self.context.get('request') else None
                )
                logger.info(f"✅ Created user account and assigned role {role.name} for employee: {employee.email}")
            except Role.DoesNotExist:
                logger.warning(f"⚠️ Role {role_id} not found for employee {employee.email}")

            # Create invite token and send email
            self._send_invite_email(employee)

        # Create user account if requested (without role)
        elif create_user and password:
            user = User.objects.create_user(
                username=employee.email,
                email=employee.email,
                password=password,
                first_name=employee.first_name,
                last_name=employee.last_name,
                is_active=True,
                is_staff=False
            )
            employee.user = user
            employee.save()

            logger.info(f"✅ Created user account for employee: {employee.email}")

        return employee

    def _send_invite_email(self, employee):
        """Create invite token and send invite email to employee."""
        from django.utils import timezone
        from datetime import timedelta
        from django.db import connection
        from .models import EmployeeInviteToken

        try:
            # Generate invite token
            token = EmployeeInviteToken.generate_token()
            expires_at = timezone.now() + timedelta(days=7)

            # Invalidate any existing tokens for this employee
            EmployeeInviteToken.objects.filter(employee=employee, used=False).update(used=True)

            # Create new invite token
            invite = EmployeeInviteToken.objects.create(
                employee=employee,
                token=token,
                expires_at=expires_at
            )

            # Get the actual subdomain from the Domain model
            from apps.tenants.models import Domain
            from django.conf import settings

            # Get the primary domain for the current tenant
            try:
                domain = Domain.objects.filter(tenant__schema_name=connection.schema_name, is_primary=True).first()
                if domain and domain.domain:
                    # Domain is stored as "cgos.eskolhub.com", extract subdomain
                    subdomain = domain.domain.split('.')[0]
                else:
                    subdomain = connection.schema_name  # Fallback to schema name
            except Exception:
                subdomain = connection.schema_name  # Fallback to schema name

            if subdomain == 'public':
                subdomain = 'demo'  # Fallback for testing

            # Build setup URL: https://{subdomain}.eskolhub.com/setup-password/{token}
            base_domain = getattr(settings, 'FRONTEND_BASE_DOMAIN', 'eskolhub.com')
            setup_url = f"https://{subdomain}.{base_domain}/setup-password/{token}"

            # Get school name if available
            school_name = None
            if employee.branch:
                school_name = employee.branch.name

            # Send invite email
            from apps.superadmin.services import EmailService
            email_sent = EmailService.send_employee_invite_email(
                to_email=employee.email,
                employee_name=employee.first_name,
                setup_url=setup_url,
                school_name=school_name
            )

            if email_sent:
                logger.info(f"✅ Invite email sent to {employee.email}")
            else:
                logger.warning(f"⚠️ Failed to send invite email to {employee.email}")

        except Exception as e:
            logger.error(f"❌ Error sending invite email to {employee.email}: {str(e)}")


class EmployeeUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating employees."""

    class Meta:
        model = Employee
        fields = [
            'first_name', 'last_name', 'middle_name', 'phone',
            'alternative_phone', 'date_of_birth', 'gender', 'national_id',
            'country', 'religion', 'document_type', 'document_number',
            'address', 'branch', 'employment_type', 'employment_status',
            'date_of_joining', 'date_of_leaving', 'job_title', 'department',
            'photo', 'emergency_contact_name', 'emergency_contact_phone',
            'emergency_contact_relationship', 'notes', 'is_active'
        ]
        read_only_fields = ['is_active']  # Prevent accidental deactivation

    def update(self, instance, validated_data):
        """Update employee and sync with user account if exists."""
        # Update employee fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Sync with user account if exists
        if instance.user:
            instance.user.first_name = instance.first_name
            instance.user.last_name = instance.last_name
            instance.user.email = instance.email
            instance.user.username = instance.email  # Keep username in sync
            instance.user.save()
            
            logger.info(f"✅ Updated employee and user: {instance.email}")
        else:
            logger.info(f"✅ Updated employee (no user account): {instance.email}")
        
        return instance


class CreateUserAccountSerializer(serializers.Serializer):
    """Serializer for creating user account for existing employee."""
    password = serializers.CharField(
        write_only=True,
        required=True,
        min_length=8
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True
    )
    
    def validate(self, data):
        """Validate passwords match."""
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({
                'confirm_password': 'Passwords do not match'
            })
        return data


class AssignRoleSerializer(serializers.Serializer):
    """Serializer for assigning role to employee."""
    role_id = serializers.IntegerField(required=True)
    branch_id = serializers.IntegerField(required=False, allow_null=True)
    
class EmployeeStudentSerializer(serializers.ModelSerializer):
    """Serializer for employee-student links."""
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_admission_number = serializers.CharField(source='student.admission_number', read_only=True)
    student_class = serializers.SerializerMethodField()
    student_photo = serializers.SerializerMethodField()
    student_gender = serializers.CharField(source='student.gender', read_only=True)
    account_balance = serializers.DecimalField(source='student.account_balance', max_digits=10, decimal_places=2, read_only=True)
    status = serializers.CharField(source='student.status', read_only=True)

    class Meta:
        model = EmployeeStudent
        fields = [
            'id', 'employee', 'student', 'student_name',
            'student_admission_number', 'student_class', 'student_photo',
            'student_gender', 'account_balance', 'status',
            'relationship', 'is_primary_contact', 'can_pickup',
            'is_emergency_contact', 'is_notifiable',
            'notes', 'linked_at'
        ]
        read_only_fields = ['id', 'linked_at']

    def get_student_class(self, obj):
        if obj.student.current_class:
            return {
                'id': obj.student.current_class.id,
                'name': obj.student.current_class.name,
                'code': obj.student.current_class.code
            }
        return None

    def get_student_photo(self, obj):
        # Check if student model has photo/profile_picture field
        if hasattr(obj.student, 'profile_picture') and obj.student.profile_picture:
            return obj.student.profile_picture
        elif hasattr(obj.student, 'photo') and obj.student.photo:
            return obj.student.photo
        # Return None if no photo field or no photo
        return None


class LinkStudentToEmployeeSerializer(serializers.Serializer):
    """Serializer for linking student to employee."""
    student_id = serializers.IntegerField(required=True)
    relationship = serializers.ChoiceField(
        choices=['father', 'mother', 'guardian', 'sibling', 'other'],
        default='guardian'
    )
    is_primary_contact = serializers.BooleanField(default=False)
    can_pickup = serializers.BooleanField(default=True)
    is_emergency_contact = serializers.BooleanField(default=False)
    is_notifiable = serializers.BooleanField(default=True)
    notes = serializers.CharField(required=False, allow_blank=True)


class StaffSubjectSerializer(serializers.ModelSerializer):
    """Serializer for staff subject assignments."""
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_code = serializers.CharField(source='subject.code', read_only=True)
    subject_abbreviation = serializers.CharField(source='subject.abbreviation', read_only=True)
    classroom_name = serializers.CharField(source='classroom.name', read_only=True)
    classroom_code = serializers.CharField(source='classroom.code', read_only=True)
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True)

    class Meta:
        model = StaffSubject
        fields = [
            'id', 'employee', 'subject', 'subject_name', 'subject_code',
            'subject_abbreviation', 'classroom', 'classroom_name', 'classroom_code',
            'academic_year', 'academic_year_name', 'assigned_at'
        ]
        read_only_fields = ['id', 'assigned_at']