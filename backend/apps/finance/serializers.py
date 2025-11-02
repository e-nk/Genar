from rest_framework import serializers
from .models import (
    AcademicSession,
    Currency,
    FeeItem,
    FeeStructure,
    FeeStructureOptionalItem,
    OptionalFeeItem,
    PaymentMethod,
    AccountCategory,
    Account,
    BranchFinanceSettings,
    AccountType,
    StudentOptionalFee
)
from django.db.models import Q


class CurrencySerializer(serializers.ModelSerializer):
    """Serializer for Currency model."""
    
    class Meta:
        model = Currency
        fields = ['id', 'code', 'name', 'symbol', 'is_active', 'created_at']
        read_only_fields = ['id', 'created_at']


class PaymentMethodSerializer(serializers.ModelSerializer):
    """Serializer for Payment Method model."""
    
    method_type_display = serializers.CharField(source='get_method_type_display', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    
    class Meta:
        model = PaymentMethod
        fields = [
            'id', 'name', 'method_type', 'method_type_display', 
            'is_active', 'requires_reference', 'is_system',
            'branch', 'branch_name', 'created_at'
        ]
        read_only_fields = ['id', 'branch', 'is_system', 'created_at']  # Added 'branch'
    
    def validate(self, data):
        """Prevent deletion of system payment methods."""
        if self.instance and self.instance.is_system:
            if not data.get('is_active', True):
                raise serializers.ValidationError(
                    "Cannot deactivate system payment methods."
                )
        return data


class AccountCategorySerializer(serializers.ModelSerializer):
    """Serializer for Account Category model."""
    
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    accounts_count = serializers.IntegerField(source='accounts.count', read_only=True)
    
    class Meta:
        model = AccountCategory
        fields = [
            'id', 'name', 'description', 'branch', 'branch_name',
            'accounts_count', 'created_at'
        ]
        read_only_fields = ['id', 'branch', 'created_at']
        
class AccountTypeSerializer(serializers.ModelSerializer):
    """Serializer for AccountType model."""
    
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    accounts_count = serializers.IntegerField(source='accounts.count', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True, allow_null=True)
    
    class Meta:
        model = AccountType
        fields = [
            'id', 'category', 'category_display', 'code', 'name', 'description',
            'is_active', 'is_system', 'branch', 'branch_name', 'accounts_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'is_system', 'created_at', 'updated_at']
    
    def validate_code(self, value):
        """Validate code uniqueness within branch."""
        request = self.context.get('request')
        if request and hasattr(request, 'active_branch'):
            branch = request.active_branch
            
            if self.instance:
                if AccountType.objects.filter(code=value, branch=branch).exclude(pk=self.instance.pk).exists():
                    raise serializers.ValidationError(f"Account type with code '{value}' already exists.")
            else:
                if AccountType.objects.filter(code=value, branch=branch).exists():
                    raise serializers.ValidationError(f"Account type with code '{value}' already exists.")
        return value


class AccountSerializer(serializers.ModelSerializer):
    """Serializer for Account model with hierarchical support."""
    
    account_type_display = serializers.CharField(source='get_account_type_display', read_only=True)
    subtype_display = serializers.SerializerMethodField()
    account_subtype_name = serializers.CharField(source='account_subtype.name', read_only=True, allow_null=True)
    category_name = serializers.CharField(source='category.name', read_only=True, allow_null=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    parent_name = serializers.CharField(source='parent.name', read_only=True, allow_null=True)
    parent_code = serializers.CharField(source='parent.code', read_only=True, allow_null=True)
    full_path = serializers.CharField(source='get_full_path', read_only=True)
    children_count = serializers.IntegerField(source='get_children_count', read_only=True)
    
    # Available account types based on account type
    available_subtypes = serializers.SerializerMethodField()
    
    class Meta:
        model = Account
        fields = [
            'id', 'code', 'name', 'account_type', 'account_type_display',
            'account_subtype', 'account_subtype_name', 'subtype_display',
            'parent', 'parent_name', 'parent_code', 'full_path', 'children_count',
            'category', 'category_name', 'description', 'balance',
            'is_active', 'is_system', 'branch', 'branch_name', 'created_by', 'created_by_name',
            'created_at', 'updated_at', 'available_subtypes',
            # Keep old fields for backward compatibility
            'asset_subtype', 'liability_subtype', 'income_subtype', 'expense_subtype', 'equity_subtype'
        ]
        read_only_fields = ['id', 'branch', 'balance', 'is_system', 'created_by', 'created_at', 'updated_at']
    
    def get_subtype_display(self, obj):
        """Get display name for subtype."""
        return obj.get_subtype_display()
    
    def get_created_by_name(self, obj):
        """Get creator's full name."""
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return "System"
    
    def get_available_subtypes(self, obj):
        """Get available subtypes for the account type."""
        request = self.context.get('request')
        if request and hasattr(request, 'active_branch'):
            account_types = AccountType.objects.filter(
                Q(branch=request.active_branch) | Q(branch__isnull=True),
                category=obj.account_type,
                is_active=True
            )
            return [{'value': at.id, 'label': at.name} for at in account_types]
        return []


class BranchFinanceSettingsSerializer(serializers.ModelSerializer):
    """Serializer for Branch Finance Settings."""
    
    currency_code = serializers.CharField(source='currency.code', read_only=True)
    currency_symbol = serializers.CharField(source='currency.symbol', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    default_receivable_account_name = serializers.CharField(
        source='default_receivable_account.name', 
        read_only=True, 
        allow_null=True
    )
    default_cash_account_name = serializers.CharField(
        source='default_cash_account.name', 
        read_only=True, 
        allow_null=True
    )
    current_academic_year_name = serializers.CharField(
        source='current_academic_year.name', 
        read_only=True, 
        allow_null=True
    )
    
    class Meta:
        model = BranchFinanceSettings
        fields = [
            'id', 'branch', 'branch_name', 'currency', 'currency_code', 'currency_symbol',
            'default_receivable_account', 'default_receivable_account_name',
            'default_cash_account', 'default_cash_account_name',
            'current_academic_year', 'current_academic_year_name',
            'invoice_prefix', 'receipt_prefix', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'created_at', 'updated_at']  
        
class OptionalFeeItemSerializer(serializers.ModelSerializer):
    """Serializer for OptionalFeeItem."""
    
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    income_account_name = serializers.CharField(source='income_account.name', read_only=True)
    income_account_code = serializers.CharField(source='income_account.code', read_only=True)
    
    class Meta:
        model = OptionalFeeItem
        fields = [
            'id', 'income_account', 'income_account_name', 'income_account_code',
            'name', 'description', 'default_amount', 'is_active',
            'branch', 'branch_name', 'created_by', 'created_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'created_by', 'created_at', 'updated_at']
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None


class FeeItemSerializer(serializers.ModelSerializer):
    """Serializer for FeeItem."""
    
    session_name = serializers.CharField(source='session.name', read_only=True)
    income_account_name = serializers.CharField(source='income_account.name', read_only=True, allow_null=True)
    optional_fee_item_name = serializers.CharField(source='optional_fee_item.name', read_only=True, allow_null=True)
    
    class Meta:
        model = FeeItem
        fields = [
            'id', 'session', 'session_name', 'name', 'description', 'amount',
            'is_optional', 'order', 'optional_fee_item', 'optional_fee_item_name',
            'income_account', 'income_account_name', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class AcademicSessionSerializer(serializers.ModelSerializer):
    """Serializer for AcademicSession."""
    
    fee_structure_name = serializers.CharField(source='fee_structure.name', read_only=True)
    fee_items = FeeItemSerializer(many=True, read_only=True)
    mandatory_total = serializers.DecimalField(
        source='get_mandatory_total',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    
    class Meta:
        model = AcademicSession
        fields = [
            'id', 'fee_structure', 'fee_structure_name', 'name', 'start_date',
            'end_date', 'order', 'is_active', 'fee_items', 'mandatory_total',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def validate(self, data):
        """Validate dates."""
        if data.get('start_date') and data.get('end_date'):
            if data['start_date'] >= data['end_date']:
                raise serializers.ValidationError({
                    'end_date': 'End date must be after start date.'
                })
        return data


class FeeStructureOptionalItemSerializer(serializers.ModelSerializer):
    """Serializer for FeeStructureOptionalItem."""
    
    optional_fee_item_name = serializers.CharField(source='optional_fee_item.name', read_only=True)
    session_name = serializers.CharField(source='session.name', read_only=True, allow_null=True)
    
    class Meta:
        model = FeeStructureOptionalItem
        fields = [
            'id', 'fee_structure', 'optional_fee_item', 'optional_fee_item_name',
            'amount', 'session', 'session_name', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class FeeStructureSerializer(serializers.ModelSerializer):
    """Serializer for FeeStructure."""
    
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True)
    curriculum_name = serializers.CharField(source='curriculum.name', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    
    sessions = AcademicSessionSerializer(many=True, read_only=True)
    classes_count = serializers.IntegerField(source='get_classes_count', read_only=True)  # Changed
    students_count = serializers.IntegerField(source='get_students_count', read_only=True)
    total_mandatory_fees = serializers.DecimalField(
        source='get_total_mandatory_fees',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )
    
    # Optional fees at structure level
    structure_optional_items = FeeStructureOptionalItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = FeeStructure
        fields = [
            'id', 'name', 'academic_year', 'academic_year_name', 'curriculum',
            'curriculum_name', 'classes', 'branch', 'branch_name', 'is_active',  # Changed 'classrooms' to 'classes'
            'created_by', 'created_by_name', 'sessions', 'classes_count',  # Changed
            'students_count', 'total_mandatory_fees', 'structure_optional_items',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'created_by', 'created_at', 'updated_at']
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            return f"{obj.created_by.first_name} {obj.created_by.last_name}"
        return None


class StudentOptionalFeeSerializer(serializers.ModelSerializer):
    """Serializer for StudentOptionalFee."""
    
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    optional_fee_item_name = serializers.CharField(source='optional_fee_item.name', read_only=True)
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True)
    session_name = serializers.CharField(source='session.name', read_only=True, allow_null=True)
    assigned_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = StudentOptionalFee
        fields = [
            'id', 'student', 'student_name', 'optional_fee_item', 'optional_fee_item_name',
            'amount', 'academic_year', 'academic_year_name', 'session', 'session_name',
            'is_active', 'assigned_by', 'assigned_by_name', 'assigned_at'
        ]
        read_only_fields = ['id', 'assigned_by', 'assigned_at']
    
    def get_assigned_by_name(self, obj):
        if obj.assigned_by:
            return f"{obj.assigned_by.first_name} {obj.assigned_by.last_name}"
        return None