from rest_framework import serializers
from .models import (
    Currency,
    PaymentMethod,
    AccountCategory,
    Account,
    BranchFinanceSettings,
    AccountType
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
    
    class Meta:
        model = BranchFinanceSettings
        fields = [
            'id', 'branch', 'branch_name', 'currency', 'currency_code', 'currency_symbol',
            'default_receivable_account', 'default_receivable_account_name',
            'default_cash_account', 'default_cash_account_name',
            'invoice_prefix', 'receipt_prefix', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'branch', 'created_at', 'updated_at']  